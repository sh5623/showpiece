import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkGate, BRIEF_HEADINGS, DIRECTION_HEADINGS } from '../skills/showpiece/scripts/gate.mjs';
import { parseSections, isFilled } from '../skills/showpiece/scripts/lib/md.mjs';

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'showpiece');
const GATE = path.join(SKILL, 'scripts', 'gate.mjs');
const roots = [];
after(() => roots.forEach((r) => rmSync(r, { recursive: true, force: true })));

// Creates <tmp>/<unique>/독서 모임 job (space and Hangul on purpose) and writes the given files into it.
function makeJob(files) {
  const root = mkdtempSync(path.join(os.tmpdir(), 'showpiece-gate-'));
  roots.push(root);
  const job = path.join(root, '독서 모임 job');
  mkdirSync(job);
  for (const [name, content] of Object.entries(files)) {
    const p = path.join(job, name);
    mkdirSync(path.dirname(p), { recursive: true });
    writeFileSync(p, content);
  }
  return job;
}
const readTemplate = (n) => readFileSync(path.join(SKILL, 'templates', n), 'utf8');
const doc = (headings, over) => headings.map((h) => `## ${h}\n${over[h] ?? 'Filled in.'}\n`).join('\n');
const filledBrief = (over = {}) => doc(BRIEF_HEADINGS, over);
const filledDirection = (over = {}) => doc(DIRECTION_HEADINGS, { "User's choice": '> I like B because it feels calm.', ...over });
const CARD = '## Adopted\n### Some Library\nLink, install, license.\n';
function fullJob({ direction = {}, omit = [], files = {} } = {}) {
  const all = {
    'BRIEF.md': filledBrief(),
    'REFERENCES.md': CARD,
    'DIRECTION.md': filledDirection(direction),
    'direction.json': '{"accentColors":[]}',
    'chosen/index.html': '<!doctype html>',
    ...files,
  };
  omit.forEach((o) => delete all[o]);
  return all;
}

test('parseSections and isFilled', () => {
  const s = parseSections('# T\n## A\nx\n### card\ny\n## B\n<!-- c -->\n');
  assert.equal(s.get('A'), 'x\n### card\ny');
  assert.equal(isFilled(s.get('A')), true);
  assert.equal(isFilled(s.get('B')), false);
  assert.equal(isFilled('text _TODO_'), false);
  assert.equal(isFilled(undefined), false);
});
test('isFilled ignores _TODO_ inside comments but not outside them', () => {
  assert.equal(isFilled('Real text.\n<!-- replace the _TODO_ marker -->'), true);
  assert.equal(isFilled('<!-- hint -->\n_TODO_'), false);
});
test('only chosen/index.html missing sends back to concepts', () => {
  const r = checkGate('build', makeJob(fullJob({ omit: ['chosen/index.html'] })));
  assert.deepEqual(r.missing, ['chosen/index.html']);
  assert.equal(r.goBackTo, 'concepts');
});

test('scout gate passes when every BRIEF section is filled', () => {
  assert.deepEqual(checkGate('scout', makeJob({ 'BRIEF.md': filledBrief() })), { ok: true, missing: [], goBackTo: null });
});
test('scout gate lists the empty section and sends back to brief', () => {
  const r = checkGate('scout', makeJob({ 'BRIEF.md': filledBrief({ Assets: '_TODO_' }) }));
  assert.equal(r.ok, false);
  assert.deepEqual(r.missing, ['BRIEF.md#Assets']);
  assert.equal(r.goBackTo, 'brief');
});
test('a section holding only an HTML comment or whitespace counts as empty', () => {
  const r = checkGate('scout', makeJob({ 'BRIEF.md': filledBrief({ Dislikes: '<!-- what to avoid -->\n  ' }) }));
  assert.deepEqual(r.missing, ['BRIEF.md#Dislikes']);
});
test('concepts gate accepts a filled "No references" section instead of cards', () => {
  assert.equal(checkGate('concepts', makeJob({ 'BRIEF.md': filledBrief(), 'REFERENCES.md': '## No references\nUser has none and search was blocked.\n' })).ok, true);
});
test('concepts gate fails with neither cards nor a filled "No references", and goes back to scout', () => {
  const r = checkGate('concepts', makeJob({ 'BRIEF.md': filledBrief(), 'REFERENCES.md': readTemplate('REFERENCES.md') }));
  assert.deepEqual(r.missing, ['REFERENCES.md#Looking for', 'REFERENCES.md#Adopted']);
  assert.equal(r.goBackTo, 'scout');
});
test('concepts gate asks for "Looking for" only when REFERENCES.md has that section', () => {
  const refs = (looking) => `## Looking for\n${looking}\n\n${CARD}`;
  const run = (text) => checkGate('concepts', makeJob({ 'BRIEF.md': filledBrief(), 'REFERENCES.md': text }));
  assert.equal(run(refs('1. A visitor sees a parcel move before reading a sentence.')).ok, true);
  assert.deepEqual(run(refs('<!-- three lines -->\n_TODO_')).missing, ['REFERENCES.md#Looking for']);
  // A job started from the earlier template has no such section and still passes.
  assert.equal(run(CARD).ok, true);
});
test('concepts gate allows at most two cards from the site list', () => {
  const card = (name, from) => `### ${name}\n- Link: https://example.com, collected 2026-01-01\n- From: ${from}\n- Signature: x\n`;
  const run = (...cards) => checkGate('concepts', makeJob({ 'BRIEF.md': filledBrief(), 'REFERENCES.md': `## Looking for\nThree lines.\n\n## Adopted\n${cards.join('\n')}` }));
  assert.equal(run(card('a', 'site list'), card('b', 'Site list'), card('c', 'search'), card('d', 'user')).ok, true);
  const r = run(card('a', 'site list'), card('b', 'site list'), card('c', 'site list'));
  assert.deepEqual(r.missing, ['REFERENCES.md#Adopted (at most 2 cards from the site list, found 3)']);
  assert.equal(r.goBackTo, 'scout');
  // The field list copied from scout.md is not a card from the list.
  assert.equal(run(card('a', 'user | site list | search'), card('b', 'site list'), card('c', 'site list')).ok, true);
});
test('build gate passes for a complete job', () => {
  assert.equal(checkGate('build', makeJob(fullJob())).ok, true);
  assert.equal(checkGate('review', makeJob(fullJob())).ok, true);
});
test('build gate fails without a quoted user choice', () => {
  for (const choice of ['They liked B.', '>   ', '> <!-- empty -->\nAgent recommends B.', '> >']) {
    const r = checkGate('build', makeJob(fullJob({ direction: { "User's choice": choice } })));
    assert.ok(r.missing.includes("DIRECTION.md#User's choice"), choice);
    assert.equal(r.goBackTo, 'concepts');
  }
  assert.ok(checkGate('build', makeJob(fullJob({ direction: { "User's choice": '> 시안 B로 가자' } }))).ok);
});
test('build gate fails when chosen/index.html or direction.json is missing or unreadable', () => {
  assert.ok(checkGate('build', makeJob(fullJob({ omit: ['chosen/index.html'] }))).missing.includes('chosen/index.html'));
  assert.ok(checkGate('build', makeJob(fullJob({ files: { 'direction.json': '{ not json' } }))).missing.includes('direction.json'));
  assert.ok(checkGate('build', makeJob(fullJob({ files: { 'direction.json': '{"accentColors":"red"}' } }))).missing.includes('direction.json'));
});
test('goBackTo names the earliest stage with something missing', () => {
  assert.equal(checkGate('build', makeJob({})).goBackTo, 'brief');
});

test('CLI exits 0 / 1 / 2 and prints MISSING and GO BACK TO lines', () => {
  const run = (...args) => spawnSync(process.execPath, [GATE, ...args], { encoding: 'utf8' });
  const ok = run('scout', makeJob({ 'BRIEF.md': filledBrief() }));
  assert.equal(ok.status, 0);
  const bad = run('scout', makeJob({ 'BRIEF.md': filledBrief({ Assets: '_TODO_' }) }));
  assert.equal(bad.status, 1);
  assert.deepEqual(bad.stdout.trim().split('\n'), ['MISSING BRIEF.md#Assets', 'GO BACK TO: brief']);
  assert.equal(run().status, 2);
  assert.equal(run('nope', '.').status, 2);
  assert.equal(run('scout').status, 2);
});

test('CLI exits 2 with one line when the job folder is missing or is a file', () => {
  const run = (...args) => spawnSync(process.execPath, [GATE, ...args], { encoding: 'utf8' });
  const missing = path.join(os.tmpdir(), 'showpiece-no-such-job', '독서 모임');
  for (const stage of ['scout', 'review']) {
    const r = run(stage, missing);
    assert.equal(r.status, 2, stage);
    assert.equal(r.stdout, '', stage);
    assert.equal(r.stderr, `job folder not found: ${missing}\n`, stage);
  }
  const file = path.join(makeJob({ 'BRIEF.md': filledBrief() }), 'BRIEF.md');
  const r = run('scout', file);
  assert.equal(r.status, 2);
  assert.equal(r.stderr, `job folder not found: ${file}\n`);
});

test('shipped templates fail their own gate until filled', () => {
  assert.equal(checkGate('scout', makeJob({ 'BRIEF.md': readTemplate('BRIEF.md') })).missing.length, 13);
  const d = checkGate('build', makeJob({ 'BRIEF.md': filledBrief(), 'REFERENCES.md': CARD, 'DIRECTION.md': readTemplate('DIRECTION.md'), 'direction.json': readTemplate('direction.json'), 'chosen/index.html': 'x' }));
  assert.equal(d.missing.length, DIRECTION_HEADINGS.length);
  assert.equal(JSON.parse(readTemplate('direction.json')).motionMaxMs, 400);
});
