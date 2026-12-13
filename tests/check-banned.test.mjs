import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DIGESTS, digestsFor, findBannedInText } from '../scripts/check-banned.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = path.join(ROOT, 'scripts', 'check-banned.mjs');
const roots = [];
after(() => roots.forEach((r) => rmSync(r, { recursive: true, force: true })));
const tmp = () => {
  const d = mkdtempSync(path.join(os.tmpdir(), 'showpiece-check-banned-'));
  roots.push(d);
  return d;
};

// Made-up words that stand in for the real list, which is kept only as digests.
const WORDS = ['quarkbeam', 'qox', '가나다', 'zeta wave', 'blue-moth'];
const FAKE = digestsFor(WORDS);
const hits = (text) => findBannedInText(text, FAKE).map(({ index, length }) => text.slice(index, index + length));

test('the shipped list holds only well-formed SHA-256 digests with lengths', () => {
  assert.equal(DIGESTS.length, 11);
  for (const d of DIGESTS) {
    assert.deepEqual(Object.keys(d).sort(), ['length', 'sha256']);
    assert.match(d.sha256, /^[0-9a-f]{64}$/);
    assert.ok(Number.isInteger(d.length) && d.length > 0);
  }
  assert.equal(new Set(DIGESTS.map((d) => d.sha256)).size, DIGESTS.length);
});

test('digestsFor lower-cases each word and keeps its length', () => {
  assert.deepEqual(digestsFor(['QuarkBeam']), digestsFor(['quarkbeam']));
  assert.equal(digestsFor(['가나다'])[0].length, 3);
});

test('finds a listed word in any case, anywhere inside other text, with its index and length', () => {
  const text = 'one\nthe QuarkBeam goes\nxquarkbeamy';
  assert.deepEqual(findBannedInText(text, FAKE), [
    { index: 8, length: 9 },
    { index: 24, length: 9 },
  ]);
  assert.deepEqual(findBannedInText('nothing here at all', FAKE), []);
});

test('a three-letter Latin word matches only when no letter or digit touches it', () => {
  for (const t of ['qox', 'a qox b', 'QOX.', '(qox)', '_qox_', '-qox-', 'qox\n', '가qox나']) assert.deepEqual(hits(t), [t.match(/qox/i)[0]], t);
  for (const t of ['qoxy', 'aqox', 'qox9', '9qox', 'qoxqox']) assert.deepEqual(hits(t), [], t);
});

test('a Hangul word matches inside other Hangul, with no boundary rule', () => {
  assert.deepEqual(hits('안녕가나다라마'), ['가나다']);
  assert.deepEqual(hits('가나 다'), []);
});

test('a word with a space or a hyphen matches only as written', () => {
  assert.deepEqual(hits('the Zeta Wave and a BLUE-MOTH'), ['Zeta Wave', 'BLUE-MOTH']);
  assert.deepEqual(hits('zetawave zeta-wave blue moth bluemoth'), []);
});

const runCli = (args, { input, digests = FAKE } = {}) => {
  const dir = tmp();
  const file = path.join(dir, 'digests.json');
  writeFileSync(file, JSON.stringify(digests));
  return spawnSync(process.execPath, [CLI, ...args], { input, encoding: 'utf8', env: { ...process.env, SHOWPIECE_BANNED_DIGESTS: file } });
};

test('CLI prints one BANNED line per hit with source and line, and never the matched text', () => {
  const dir = tmp();
  const a = path.join(dir, 'a.md');
  const b = path.join(dir, 'b.md');
  writeFileSync(a, 'line one\nline two\nhas QuarkBeam and qox\n');
  writeFileSync(b, 'clean\n');
  const r = runCli([a, b]);
  assert.equal(r.status, 1);
  assert.equal(r.stdout, `BANNED ${a}:3\nBANNED ${a}:3\n`);
  for (const w of WORDS) {
    assert.ok(!r.stdout.toLowerCase().includes(w), w);
    assert.ok(!r.stderr.toLowerCase().includes(w), w);
  }
});

test('CLI reads standard input for "-" and exits 0 when nothing is found', () => {
  const hit = runCli(['-'], { input: 'a\nb\nc zeta wave\n' });
  assert.equal(hit.status, 1);
  assert.equal(hit.stdout, 'BANNED stdin:3\n');
  assert.ok(!hit.stdout.includes('zeta'));
  const clean = runCli(['-'], { input: 'nothing to see\n' });
  assert.equal(clean.status, 0);
  assert.equal(clean.stdout, '');
});

test('CLI exits 2 with usage when no source is given or a file cannot be read', () => {
  const none = runCli([]);
  assert.equal(none.status, 2);
  assert.match(none.stderr, /usage: node scripts\/check-banned\.mjs/);
  assert.equal(runCli([path.join(tmp(), 'missing.md')]).status, 2);
});
