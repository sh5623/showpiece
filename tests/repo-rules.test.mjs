import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { builtinModules } from 'node:module';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SELF = 'tests/repo-rules.test.mjs';
const SKILL_DIR = path.join(ROOT, 'skills', 'showpiece');
const BANNED = ['redacted-1', 'redacted-2', 'redacted-3', 'redacted-4', 'redacted-5', 'redacted-6', 'redacted-7', 'redacted-8', 'redacted-9', 'redacted-10', 'redacted-11'];
// Font, image, video and archive files: the repo knows these as binaries.
const BINARY_EXTS = ['.woff', '.woff2', '.ttf', '.otf', '.png', '.jpg', '.jpeg', '.webp', '.mp4', '.zip'];
const roots = [];
after(() => roots.forEach((r) => rmSync(r, { recursive: true, force: true })));

// Tracked files plus untracked-but-not-ignored files, so the rules bite before a commit too.
function repoFiles() {
  const out = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8' });
  return [...new Set(out.split('\0').filter(Boolean))].filter((f) => existsSync(path.join(ROOT, f)));
}

function findBanned(words, files = repoFiles(), root = ROOT) {
  const patterns = words.map((w) => (/^[a-z]{3}$/i.test(w) ? new RegExp(`\\b${w}\\b`, 'i') : new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')));
  const hits = [];
  for (const f of files) {
    if (f === SELF) continue;
    // A binary file's bytes are not text, so only its path is checked; text files are read whole.
    const text = BINARY_EXTS.includes(path.extname(f).toLowerCase()) ? '' : readFileSync(path.join(root, f), 'utf8');
    patterns.forEach((re, i) => {
      if (re.test(text) || re.test(f)) hits.push(`${f}: ${words[i]}`);
    });
  }
  return hits;
}

function readFrontMatter(rel, root = ROOT) {
  const text = readFileSync(path.join(root, rel), 'utf8');
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  assert.ok(m, `${rel} has no front matter`);
  const fm = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!kv) continue;
    let v = kv[2].trim();
    const quoted = /^(["']).*\1$/.test(v);
    if (quoted) v = v.slice(1, -1);
    else assert.ok(!/: /.test(v) && !/ #/.test(v), `${rel}: unquoted value of "${kv[1]}" contains ": " or " #" and is invalid YAML`);
    fm[kv[1]] = v;
  }
  return fm;
}

const BUILTINS = new Set(builtinModules);
const IMPORT_RES = [
  /\b(?:import|export)\s+(?:[^'"()]*?\bfrom\s*)?['"]([^'"]+)['"]/g, // static import / export ... from, bare import 'x'
  /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g, // dynamic import()
  /\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g, // require()
];

function isAllowedSpecifier(spec, fromFile, skillDir) {
  if (spec.startsWith('node:')) return true;
  if (spec === 'playwright') return true;
  if (spec.startsWith('.') || path.isAbsolute(spec)) {
    const target = path.resolve(path.dirname(fromFile), spec);
    const rel = path.relative(skillDir, target);
    return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
  }
  return BUILTINS.has(spec);
}

function listFilesUnder(dir, ext) {
  const out = [];
  const walk = (d) => {
    for (const name of readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, name.name);
      if (name.isDirectory()) walk(p);
      else if (name.name.endsWith(ext)) out.push(p);
    }
  };
  if (existsSync(dir)) walk(dir);
  return out;
}

function findOutsideImports(skillDir = SKILL_DIR) {
  const hits = [];
  for (const file of listFilesUnder(skillDir, '.mjs')) {
    const text = readFileSync(file, 'utf8');
    for (const re of IMPORT_RES) {
      for (const m of text.matchAll(re)) {
        if (!isAllowedSpecifier(m[1], file, skillDir)) hits.push(`${path.relative(skillDir, file)}: ${m[1]}`);
      }
    }
  }
  return hits;
}

function findFilesByExt(exts, files = repoFiles()) {
  return files.filter((f) => exts.includes(path.extname(f).toLowerCase()));
}

function imageProblems(files = repoFiles()) {
  const bad = [];
  for (const f of files.filter((x) => x.startsWith('docs/images/'))) {
    const ext = path.extname(f).toLowerCase();
    if (ext !== '.svg' && ext !== '.png') bad.push(`${f}: extension ${ext}`);
    else if (statSync(path.join(ROOT, f)).size > 600 * 1024) bad.push(`${f}: over 600KB`);
  }
  return bad;
}


test('forbidden words appear nowhere in the repo', () => {
  assert.deepEqual(findBanned(BANNED), []);
});

test('forbidden-word scan skips the bytes of binary files but still checks their names and every text file', () => {
  const root = mkdtempSync(path.join(os.tmpdir(), 'showpiece-banned-'));
  roots.push(root);
  mkdirSync(path.join(root, 'docs'));
  const word = BANNED.find((w) => /^[a-z]{3}$/i.test(w));
  // PNG signature, then every banned word between non-word bytes, as compressed image data can hold by chance.
  const bytes = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), ...BANNED.map((w) => Buffer.from(` ${w} `))]);
  writeFileSync(path.join(root, 'docs', 'chart.png'), bytes);
  writeFileSync(path.join(root, 'docs', 'notes.md'), `A note that names ${word} in plain text.\n`);
  writeFileSync(path.join(root, 'docs', `${word}.png`), Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  assert.deepEqual(findBanned(BANNED, ['docs/chart.png'], root), []);
  assert.deepEqual(findBanned(BANNED, ['docs/notes.md'], root), [`docs/notes.md: ${word}`]);
  assert.deepEqual(findBanned(BANNED, [`docs/${word}.png`], root), [`docs/${word}.png: ${word}`]);
});

test('SKILL.md has name and description front matter', () => {
  const fm = readFrontMatter('skills/showpiece/SKILL.md');
  assert.equal(fm.name, 'showpiece');
  assert.ok(fm.description.length > 40 && fm.description.length <= 1024);
});

test('skill folder imports nothing outside itself', () => {
  assert.deepEqual(findOutsideImports(), []);
});

test('no font, image or archive binaries are committed outside docs/images/', () => {
  assert.deepEqual(findFilesByExt(BINARY_EXTS).filter((f) => !f.startsWith('docs/images/')), []);
});

test('images under docs/images/ are .svg or .png and each under 600KB', () => {
  const bad = imageProblems();
  assert.deepEqual(bad, []);
});
