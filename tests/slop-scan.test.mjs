import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { scan } from '../skills/showpiece/scripts/slop-scan.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SCRIPT = path.join(ROOT, 'skills/showpiece/scripts/slop-scan.mjs');
const fixture = (name) => path.join(ROOT, 'tests/fixtures/slop', name);
const catalog = JSON.parse(readFileSync(path.join(ROOT, 'skills/showpiece/library/slop-catalog.json'), 'utf8'));
const tmp = () => mkdtempSync(path.join(tmpdir(), 'showpiece-slop-'));

for (const rule of catalog) {
  test(`${rule.id}: flags hit fixture, not clean fixture`, () => {
    assert.ok(scan([fixture(`${rule.id}.hit.html`)]).some((f) => f.id === rule.id));
    assert.ok(!scan([fixture(`${rule.id}.clean.html`)]).some((f) => f.id === rule.id));
  });
}

// Extra fixtures named <id>.<variant>.hit|clean.<ext> cover the CSS, SCSS and JSX branches.
const variants = readdirSync(path.join(ROOT, 'tests/fixtures/slop')).filter((n) => /^[a-z-]+\.[a-z]+\.(hit|clean)\.[a-z]+$/.test(n));
test('variant fixtures exist for css and jsx branches', () => {
  assert.ok(variants.length >= 9);
});
for (const name of variants) {
  const [id, , kind] = name.split('.');
  test(`${id}: variant fixture ${name} is ${kind === 'hit' ? 'flagged' : 'not flagged'}`, () => {
    assert.equal(scan([fixture(name)]).some((f) => f.id === id), kind === 'hit');
  });
}

test('catalog has 12+ rules, 5+ per generation, unique ids, compilable patterns', () => {
  assert.ok(catalog.length >= 12);
  for (const gen of [1, 2]) assert.ok(catalog.filter((r) => r.generation === gen).length >= 5, `generation ${gen}`);
  assert.equal(new Set(catalog.map((r) => r.id)).size, catalog.length);
  for (const r of catalog) {
    assert.ok([1, 2].includes(r.generation), r.id);
    for (const k of ['title', 'why', 'pattern']) assert.ok(typeof r[k] === 'string' && r[k].trim(), `${r.id}.${k}`);
    assert.ok(!r.why.includes('\n') && /[.!]$/.test(r.why), `${r.id}: why is one sentence`);
    assert.ok(Array.isArray(r.fileTypes) && r.fileTypes.length > 0, r.id);
    assert.doesNotThrow(() => new RegExp(r.pattern, r.flags ?? ''), r.id);
    if (r.alsoPattern) assert.doesNotThrow(() => new RegExp(r.alsoPattern, r.flags ?? ''), r.id);
    assert.ok(r.minCount === undefined || Number.isInteger(r.minCount), r.id);
  }
});

test('accepted ids are not reported', () => {
  assert.deepEqual(scan([fixture('gradient-text.hit.html')], { accepted: ['gradient-text'] }), []);
});

test('skips node_modules, dist, build, .next, job refs and captures, and files over 512KB', () => {
  const dir = tmp();
  const bad = '<h1 style="-webkit-background-clip: text">x</h1>\n';
  for (const sub of ['node_modules/a', 'dist', 'build', '.next', '.showpiece/독서 모임/refs', '.showpiece/job/captures']) {
    mkdirSync(path.join(dir, sub), { recursive: true });
    writeFileSync(path.join(dir, sub, 'bad.html'), bad);
  }
  writeFileSync(path.join(dir, 'huge.html'), bad + ' '.repeat(512 * 1024 + 1));
  writeFileSync(path.join(dir, 'notes.md'), bad);
  assert.deepEqual(scan([dir]), []);
  mkdirSync(path.join(dir, 'src'));
  writeFileSync(path.join(dir, 'src', 'ok.html'), bad);
  const found = scan([dir]);
  assert.equal(found.length, 1);
  assert.equal(found[0].file, path.join(dir, 'src', 'ok.html'));
});

test('findings carry a 1-based line number and an excerpt under 160 chars', () => {
  const dir = tmp();
  const file = path.join(dir, 'long.html');
  writeFileSync(file, '<p>ok</p>\n' + 'x'.repeat(400) + ' transition: all 1s ' + 'y'.repeat(400) + '\n');
  const [f] = scan([file]);
  assert.equal(f.id, 'transition-all');
  assert.equal(f.generation, 1);
  assert.equal(f.line, 2);
  assert.ok(f.excerpt.length < 160);
  assert.ok(f.excerpt.includes('transition: all'));
});

const run = (args, cwd) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', cwd });

test('overlapping input paths do not duplicate findings', () => {
  const one = scan([fixture('gradient-text.hit.html')]);
  const dir = path.dirname(fixture('gradient-text.hit.html'));
  const both = scan([dir, fixture('gradient-text.hit.html'), dir]).filter((f) => f.id === 'gradient-text' && f.file.endsWith('gradient-text.hit.html'));
  assert.equal(both.length, one.length);
});

test('job refs/captures are skipped when the root is given as a relative path', () => {
  const job = path.join(tmp(), '.showpiece', 'my job');
  mkdirSync(path.join(job, 'refs'), { recursive: true });
  mkdirSync(path.join(job, 'captures'), { recursive: true });
  writeFileSync(path.join(job, 'refs', 'x.html'), '<i style="transition: all 1s"></i>');
  writeFileSync(path.join(job, 'captures', 'x.html'), '<i style="transition: all 1s"></i>');
  const r = run(['.'], job);
  assert.equal(r.status, 0);
  assert.equal(run(['..'], path.join(job, 'refs')).status, 0);
});

test('CLI --json prints only an array, exits 1 on findings and 0 on none', () => {
  const hit = run([fixture('gradient-text.hit.html'), '--json'], tmpdir());
  assert.equal(hit.status, 1);
  const arr = JSON.parse(hit.stdout);
  assert.ok(Array.isArray(arr) && arr[0].id === 'gradient-text');
  const clean = run([fixture('gradient-text.clean.html'), '--json'], tmpdir());
  assert.equal(clean.status, 0);
  assert.deepEqual(JSON.parse(clean.stdout), []);
  const accepted = run([fixture('gradient-text.hit.html'), '--accepted', 'gradient-text,x'], tmpdir());
  assert.equal(accepted.status, 0);
});

test('CLI prints readable lines without --json and exits 2 on bad usage', () => {
  const text = run([fixture('transition-all.hit.html')], tmpdir());
  assert.equal(text.status, 1);
  assert.match(text.stdout, /transition-all/);
  assert.equal(run([], tmpdir()).status, 2);
  assert.equal(run(['--bogus', fixture('transition-all.hit.html')], tmpdir()).status, 2);
  assert.equal(run([fixture('nope-missing.html')], tmpdir()).status, 2);
});

test('CLI handles a job folder with spaces and Hangul, and a folder with nothing to scan', () => {
  const dir = path.join(tmp(), '독서 모임');
  mkdirSync(path.join(dir, 'concepts', 'a b'), { recursive: true });
  writeFileSync(path.join(dir, 'BRIEF.md'), '# Brief\n');
  assert.equal(run([dir], tmpdir()).status, 0);
  writeFileSync(path.join(dir, 'concepts', 'a b', 'index.html'), '<style>.a{transition:all .2s}</style>');
  const r = run([dir, '--json'], tmpdir());
  assert.equal(r.status, 1);
  assert.equal(JSON.parse(r.stdout)[0].id, 'transition-all');
});
