import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkConcepts } from '../skills/showpiece/scripts/concepts-check.mjs';
import { scan } from '../skills/showpiece/scripts/slop-scan.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const JOB = path.join(ROOT, 'examples', 'demo-job');
const IMAGES = ['docs/images/flow.svg', 'docs/images/concept-board.png', 'docs/images/review-captures.png'];

const read = (rel) => readFileSync(path.join(ROOT, rel), 'utf8');
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Concept folder names under examples/demo-job/concepts/.
const conceptDirs = () =>
  existsSync(path.join(JOB, 'concepts'))
    ? readdirSync(path.join(JOB, 'concepts'), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort()
    : [];

test('README embeds the three images with alt text and every referenced image exists', () => {
  for (const f of ['README.md', 'README.ko.md']) {
    const t = read(f);
    for (const img of IMAGES) {
      const m = t.match(new RegExp(`!\\[([^\\]]*)\\]\\(${escapeRe(img)}\\)`));
      assert.ok(m, `${f} embeds ${img}`);
      assert.ok(m[1].trim().length > 0, `${f}: ${img} has alt text`);
    }
    for (const [, ref] of t.matchAll(/(docs\/images\/[^\s)"'>]+)/g)) assert.ok(existsSync(path.join(ROOT, ref)), `${f} -> ${ref}`);
  }
  for (const img of IMAGES) assert.ok(existsSync(path.join(ROOT, img)), img);
});

test('flow.svg names the five stages and the gate, and has a title for screen readers', () => {
  const t = read('docs/images/flow.svg');
  for (const s of ['Brief', 'Scout', 'Concepts', 'Build', 'Review', 'gate']) assert.ok(t.includes(s), s);
  assert.match(t, /<title>/);
  // Drawn by hand with system fonts: no web fonts, no outside resources.
  assert.doesNotMatch(t, /@import|@font-face|(?:href|src)\s*=\s*["']https?:/i);
});

test('demo job passes concepts-check', () => {
  const r = checkConcepts(JOB);
  assert.deepEqual(r.problems, []);
  assert.equal(r.ok, true);
});

test('each demo concept records exactly what the pattern scan finds in it', () => {
  const dirs = conceptDirs();
  assert.ok(dirs.length >= 2, 'demo job has concepts');
  for (const dir of dirs) {
    const data = JSON.parse(read(`examples/demo-job/concepts/${dir}/concept.json`));
    const found = [...new Set(scan([path.join(JOB, 'concepts', dir)]).map((f) => f.id))].sort();
    assert.deepEqual([...(data.commonPatterns ?? ['not scanned'])].sort(), found, dir);
  }
});

test('demo concepts load nothing from outside except web font stylesheets', () => {
  // The SVG namespace is a name, not a download.
  const allowed = /^(?:https:\/\/fonts\.(?:googleapis|gstatic)\.com(?:\/|$)|http:\/\/www\.w3\.org\/2000\/svg$)/;
  const dirs = conceptDirs();
  assert.ok(dirs.length >= 2, 'demo job has concepts');
  for (const dir of dirs) {
    const t = read(`examples/demo-job/concepts/${dir}/index.html`);
    const urls = [...t.matchAll(/https?:\/\/[^\s"')<>]+/g)].map((m) => m[0]);
    assert.deepEqual(urls.filter((u) => !allowed.test(u)), [], dir);
    assert.doesNotMatch(t, /<img\b/i, `${dir} draws with HTML, CSS and SVG only`);
  }
});
