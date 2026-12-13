#!/usr/bin/env node
// Finds the repository's forbidden words without writing them down. The list is kept only as SHA-256 digests of
// the lower-cased words with their lengths; text is lower-cased and a window of each listed length slides over it.
// A word of exactly three Latin letters counts only when no letter or digit touches it on either side.
// Usage: node scripts/check-banned.mjs <file...|->   ("-" reads standard input)
//   prints "BANNED <source>:<line>" per hit and never the matched text; exit 0 none, 1 hits, 2 usage or unreadable file
// Lives outside the skill folder and is not installed with it. Tests may point SHOWPIECE_BANNED_DIGESTS at a JSON
// file with a list of their own ({ sha256, length } entries) so that no real word has to appear in a test.
import * as crypto from 'node:crypto';
import { readFileSync } from 'node:fs';
import { isMain } from '../skills/showpiece/scripts/lib/is-main.mjs';

export const DIGESTS = [
  { sha256: '0ba53dcc51f967fb319593ee35f44093783e44ecf1aa931c39b2281f8d08fb0b', length: 3 },
  { sha256: '186e48cd0cb01d5e5043dfc1c88a46e8dfa81b3a502bcd01b0c72d001172409e', length: 7 },
  { sha256: '2272edd0cf5d3f84d3b092ab4aef7ce946ab5e9f6b3e521d71f80c43cd549039', length: 3 },
  { sha256: '3cf0837fc5c7aba153f2ea0db39d4b87646413fe923d1f2615873123db3be1f9', length: 5 },
  { sha256: '4ff17c038d9bcf735ec2e7c96c24fd66484466a8dabac7978ebf889a4d856aae', length: 3 },
  { sha256: '59b433dd356c51474f41c7b6ff1374284589040e068a50e53d5e7cd3e97e719a', length: 5 },
  { sha256: '646435f32df72f88e3fd424b75f2219bc77eb0002a2c8136299678b63dc93cdb', length: 9 },
  { sha256: '9c47ed6ea4204daa69738ffc7f4e41b573a66b30723b924ed9222e1a12804f8d', length: 3 },
  { sha256: 'a4463f95d8aef0ae986a565adfdef072a8092e1f3f70731b1c4b3a06dad2cdac', length: 8 },
  { sha256: 'd407ebfc218083fc423530ee8d145ef86bac5bf31ffc9cad4525d46fd7959f47', length: 14 },
  { sha256: 'e8856f9b0a77eb1e02ff797e8b1b89c4987ce0d26aad6c301df7ff76d7d7c196', length: 10 },
];

// One-shot hashing where the runtime has it (Node 20.12+), the streaming API otherwise.
const sha256 = typeof crypto.hash === 'function' ? (s) => crypto.hash('sha256', s) : (s) => crypto.createHash('sha256').update(s).digest('hex');

// { sha256, length } entries for a list of words, for a list of one's own.
export function digestsFor(words) {
  return words.map((w) => {
    const lower = w.toLowerCase();
    return { sha256: sha256(lower), length: lower.length };
  });
}

// Lower-cases character by character when the whole-string form changes the length, so indexes still point into text.
function lowerKeepingIndexes(text) {
  const lower = text.toLowerCase();
  if (lower.length === text.length) return lower;
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const c = text[i].toLowerCase();
    out += c.length === 1 ? c : text[i];
  }
  return out;
}

const LATIN3 = /^[a-z]{3}$/;
const WORD_CHAR = /[a-z0-9]/;

// [{ index, length }] of every listed word in text, by index.
export function findBannedInText(text, digests = DIGESTS) {
  const byLength = new Map();
  for (const d of digests) {
    if (!byLength.has(d.length)) byLength.set(d.length, new Set());
    byLength.get(d.length).add(d.sha256);
  }
  const lower = lowerKeepingIndexes(String(text));
  const out = [];
  for (const [length, set] of byLength) {
    for (let i = 0; i + length <= lower.length; i++) {
      const window = lower.slice(i, i + length);
      if (!set.has(sha256(window))) continue;
      if (LATIN3.test(window) && (WORD_CHAR.test(lower[i - 1] ?? '') || WORD_CHAR.test(lower[i + length] ?? ''))) continue;
      out.push({ index: i, length });
    }
  }
  return out.sort((a, b) => a.index - b.index || a.length - b.length);
}

// ---- CLI ----

const USAGE = 'usage: node scripts/check-banned.mjs <file...|->   ("-" reads standard input)\n';

function loadDigests() {
  const file = process.env.SHOWPIECE_BANNED_DIGESTS;
  return file ? JSON.parse(readFileSync(file, 'utf8')) : DIGESTS;
}

function main(argv) {
  if (argv.length === 0) {
    process.stderr.write(USAGE);
    return 2;
  }
  const digests = loadDigests();
  let found = 0;
  for (const source of argv) {
    let text;
    try {
      text = source === '-' ? readFileSync(0, 'utf8') : readFileSync(source, 'utf8');
    } catch {
      process.stderr.write(`cannot read ${source}\n${USAGE}`);
      return 2;
    }
    const name = source === '-' ? 'stdin' : source;
    // Line numbers come from one pass over the newline positions, so a long input stays fast.
    const newlines = [];
    for (let i = text.indexOf('\n'); i !== -1; i = text.indexOf('\n', i + 1)) newlines.push(i);
    let line = 0;
    for (const hit of findBannedInText(text, digests)) {
      while (line < newlines.length && newlines[line] < hit.index) line++;
      process.stdout.write(`BANNED ${name}:${line + 1}\n`);
      found++;
    }
  }
  return found > 0 ? 1 : 0;
}

if (isMain(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
