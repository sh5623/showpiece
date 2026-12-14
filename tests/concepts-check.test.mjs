import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkConcepts, buildBoard } from '../skills/showpiece/scripts/concepts-check.mjs';

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'showpiece');
const CLI = path.join(SKILL, 'scripts', 'concepts-check.mjs');
const roots = [];
after(() => roots.forEach((r) => rmSync(r, { recursive: true, force: true })));

const CARDS = '## Adopted\n### r1\nLink, what is taken, license.\n\n## No references\n_TODO_\n';
const NO_REFS = '## Adopted\n_TODO_\n\n## No references\nThe user has none and search was blocked.\n';

const conceptA = () => ({
  id: 'a',
  name: 'Ledger',
  oneLiner: 'The club as a reading ledger.',
  axes: { layout: 'split screen', typeVoice: 'quiet grotesk', colorAnchor: 'paper white', wowType: 'product-demo', density: 'dense', motionLevel: 'M1' },
  wow: 'Ticking a chapter fills the shared progress bar.',
  references: ['r1', 'r2'],
  borrowed: 'A dated left rail from r1; tight table rows from r2.',
  invented: 'Each chapter is a ledger line the whole club signs.',
  fonts: { display: 'Inter', body: 'Inter', label: 'IBM Plex Mono' },
  colors: { base: 'oklch(0.98 0.01 90)', support: 'oklch(0.35 0.02 250)', accent: 'oklch(0.65 0.19 30)' },
});
const conceptB = () => ({
  ...conceptA(),
  id: 'b',
  name: 'Margins',
  axes: { layout: 'single column', typeVoice: 'bookish serif', colorAnchor: 'deep green', wowType: 'type-led', density: 'airy', motionLevel: 'M0' },
  references: ['r3', 'r4'],
});
const conceptC = () => ({
  ...conceptA(),
  id: 'c',
  name: 'Shelf',
  axes: { layout: 'card grid', typeVoice: 'rounded sans', colorAnchor: 'warm orange', wowType: 'scroll-narrative', density: 'medium', motionLevel: 'M2' },
  references: ['r5', 'r6'],
});
// Same type voice and color anchor as A, and only layout and density differ.
const sameTypeAndColorB = () => ({ ...conceptA(), id: 'b', references: ['r3', 'r4'], axes: { ...conceptA().axes, layout: 'single column', density: 'airy' } });

// Creates <tmp>/<unique>/독서 모임 job (space and Hangul on purpose) with concepts/<id>/{concept.json,index.html}.
function makeConceptJob(concepts, { references = CARDS, noIndex = [], files = {} } = {}) {
  const root = mkdtempSync(path.join(os.tmpdir(), 'showpiece-concepts-'));
  roots.push(root);
  const job = path.join(root, '독서 모임 job');
  mkdirSync(path.join(job, 'concepts'), { recursive: true });
  writeFileSync(path.join(job, 'REFERENCES.md'), references);
  for (const c of concepts) {
    const dir = path.join(job, 'concepts', c.id);
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, 'concept.json'), typeof c.raw === 'string' ? c.raw : JSON.stringify(c, null, 2));
    if (!noIndex.includes(c.id)) writeFileSync(path.join(dir, 'index.html'), `<!doctype html><title>${c.id}</title>`);
  }
  for (const [name, content] of Object.entries(files)) writeFileSync(path.join(job, name), content);
  return job;
}
const run = (...args) => spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8' });
const problemsOf = (dir, opts) => checkConcepts(dir, opts).problems.join('\n');

test('three concepts differing on 4+ axes pass and a board is written', () => {
  const dir = makeConceptJob([conceptA(), conceptB(), conceptC()]);
  const r = checkConcepts(dir);
  assert.deepEqual(r.problems, []);
  assert.equal(r.ok, true);
  assert.equal(r.pairs.length, 3);
  assert.deepEqual(r.pairs[0], { a: 'a', b: 'b', differing: ['layout', 'typeVoice', 'colorAnchor', 'wowType', 'density', 'motionLevel'] });
  const board = buildBoard(dir);
  assert.equal(board, path.join(dir, 'concepts', 'index.html'));
  assert.ok(readFileSync(board, 'utf8').includes('<iframe'));
});

test('two concepts sharing three axes fail with the pair named', () => {
  const r = checkConcepts(makeConceptJob([conceptA(), { ...conceptA(), id: 'b', references: ['r3', 'r4'], axes: { ...conceptA().axes, layout: 'x', density: 'y', wowType: 'type-led' } }]));
  assert.equal(r.ok, false);
  assert.match(r.problems.join('\n'), /a.+b.+differ on 3/);
  assert.deepEqual(r.pairs, [{ a: 'a', b: 'b', differing: ['layout', 'wowType', 'density'] }]);
});

test('a single concept, a shared reference, a missing wow, a missing index.html each fail', () => {
  assert.match(problemsOf(makeConceptJob([conceptA()])), /expected 2 or 3 concepts, found 1/);
  assert.match(problemsOf(makeConceptJob([conceptA(), conceptB(), conceptC(), { ...conceptC(), id: 'd', references: ['r7', 'r8'] }])), /found 4/);
  assert.match(problemsOf(makeConceptJob([conceptA(), { ...conceptB(), references: ['r3', 'R1 '] }])), /a and b share references: r1/);
  assert.match(problemsOf(makeConceptJob([conceptA(), { ...conceptB(), references: ['r3'] }])), /b: needs at least 2 references, has 1/);
  assert.match(problemsOf(makeConceptJob([conceptA(), { ...conceptB(), references: ['r3', ' R3'] }])), /b: needs at least 2 references, has 1/);
  assert.match(problemsOf(makeConceptJob([conceptA(), { ...conceptB(), wow: '  ' }])), /b: wow is empty/);
  assert.match(problemsOf(makeConceptJob([conceptA(), conceptB()], { noIndex: ['b'] })), /b: concepts\/b\/index\.html is missing/);
});

test('a concept folder without a readable concept.json is reported, not thrown', () => {
  assert.match(problemsOf(makeConceptJob([conceptA(), { id: 'b', raw: '{ not json' }])), /concepts\/b\/concept\.json is not valid JSON/);
  const noJson = makeConceptJob([conceptA(), conceptB()]);
  mkdirSync(path.join(noJson, 'concepts', 'c'));
  assert.match(problemsOf(noJson), /concepts\/c\/concept\.json is missing/);
  assert.match(problemsOf(makeConceptJob([conceptA(), { ...conceptB(), fonts: { display: 'Fraunces' } }])), /b: fonts\.body is missing/);
});

test('a "No references" job skips the references rules', () => {
  const noRefs = [{ ...conceptA(), references: [] }, { ...conceptB(), references: [] }];
  assert.equal(checkConcepts(makeConceptJob(noRefs, { references: NO_REFS })).ok, true);
  assert.match(problemsOf(makeConceptJob(noRefs)), /a: needs at least 2 references, has 0/);
});

test('with fixed typeVoice and colorAnchor, two differing free axes are enough', () => {
  const dirWithSameTypeAndColor = makeConceptJob([conceptA(), sameTypeAndColorB()]);
  assert.equal(checkConcepts(dirWithSameTypeAndColor, { fixedAxes: ['typeVoice', 'colorAnchor'] }).ok, true);
  assert.match(problemsOf(dirWithSameTypeAndColor), /a and b differ on 2 of 6 axes/);
  const oneFree = makeConceptJob([conceptA(), { ...sameTypeAndColorB(), axes: { ...conceptA().axes, layout: 'single column' } }]);
  assert.match(problemsOf(oneFree, { fixedAxes: ['typeVoice', 'colorAnchor'] }), /a and b differ on 1 of 4 free axes/);
  const typo = problemsOf(dirWithSameTypeAndColor, { fixedAxes: ['typeface'] });
  assert.match(typo, /unknown fixed axis "typeface"/);
  assert.match(typo, /a and b differ on 2 of 6 axes, need 4/);
});

test('unknown wowType or motionLevel is reported', () => {
  assert.match(problemsOf(makeConceptJob([{ ...conceptA(), axes: { ...conceptA().axes, wowType: 'hero-video' } }, conceptB()])), /a: unknown wowType "hero-video"/);
  assert.match(problemsOf(makeConceptJob([conceptA(), { ...conceptB(), axes: { ...conceptB().axes, motionLevel: 'M4' } }])), /b: unknown motionLevel "M4"/);
});

test('extend mode accepts exactly one concept and rejects two', () => {
  assert.equal(checkConcepts(makeConceptJob([conceptA()]), { extend: true }).ok, true);
  assert.equal(checkConcepts(makeConceptJob([{ ...conceptA(), references: [] }]), { extend: true }).ok, true);
  assert.equal(checkConcepts(makeConceptJob([conceptA(), conceptB()]), { extend: true }).ok, false);
  assert.match(problemsOf(makeConceptJob([{ ...conceptA(), wow: '' }]), { extend: true }), /a: wow is empty/);
  assert.match(problemsOf(makeConceptJob([conceptA()], { noIndex: ['a'] }), { extend: true }), /index\.html is missing/);
});

test('board escapes HTML in concept names', () => {
  const html = readFileSync(buildBoard(makeConceptJob([{ ...conceptA(), name: '<script>x</script>' }, conceptB()])), 'utf8');
  assert.ok(!html.includes('<script>x'));
  assert.ok(html.includes('&lt;script&gt;x'));
});

test('board shows each concept as a column with its sections, and says when the pattern scan did not run', () => {
  const html = readFileSync(buildBoard(makeConceptJob([{ ...conceptA(), commonPatterns: ['centered-hero'] }, { ...conceptB(), commonPatterns: [] }, conceptC()])), 'utf8');
  assert.equal(html.split('<article class="concept"').length - 1, 3);
  for (const label of ['Signature move', 'Color', 'Type', 'Six axes', 'What is new', 'Borrowed from', 'Common patterns']) {
    assert.equal(html.split('<h3 class="lbl">' + label + '</h3>').length - 1, 3, label);
  }
  for (const text of ['r1', 'A dated left rail', 'ledger line the whole club signs', 'Ticking a chapter', 'IBM Plex Mono', 'oklch(0.65 0.19 30)', 'split screen', 'bookish serif', 'scroll-narrative', 'centered-hero', 'None found', 'Not scanned']) assert.ok(html.includes(text), text);
  assert.ok(html.includes('style="flex: 1; background: oklch(0.65 0.19 30)"'), 'the accent is drawn in the palette strip');
});

test('board marks an axis value another concept shares, and counts the axes each pair differs on', () => {
  const html = readFileSync(buildBoard(makeConceptJob([conceptA(), sameTypeAndColorB()])), 'utf8');
  // typeVoice, colorAnchor, wowType and motionLevel are the same in both.
  assert.equal(html.split('same as <span class="id">b</span>').length - 1, 4);
  assert.equal(html.split('same as <span class="id">a</span>').length - 1, 4);
  assert.ok(html.includes('<span class="id">a</span>–<span class="id">b</span> 2/6'));
});

test('board splits borrowed into one entry per reference only when the text is written that way', () => {
  const html = readFileSync(buildBoard(makeConceptJob([{ ...conceptA(), borrowed: 'r1 — a dated left rail. r2 — tight table rows.' }, conceptB()])), 'utf8');
  assert.ok(html.includes('<li><span class="ref">r1</span><span>a dated left rail.</span></li>'));
  assert.ok(html.includes('<li><span class="ref">r2</span><span>tight table rows.</span></li>'));
  // B's text does not start with a reference, so it stays whole after its reference chips.
  assert.ok(html.includes('<span class="ref">r3</span><span class="ref">r4</span></div><p class="body">A dated left rail from r1; tight table rows from r2.</p>'));
});

test('borrowed and invented are shown escaped, marked when empty, and not enforced by the check', () => {
  const dir = makeConceptJob([{ ...conceptA(), borrowed: '<b>rail</b>', invented: '' }, { ...conceptB(), borrowed: undefined, invented: undefined }]);
  assert.equal(checkConcepts(dir).ok, true);
  const html = readFileSync(buildBoard(dir), 'utf8');
  assert.ok(html.includes('&lt;b&gt;rail&lt;/b&gt;'));
  assert.ok(!html.includes('<b>rail'));
  assert.equal(html.split('Not filled').length - 1, 3);
});

test('board fills its slots in one pass, so a name holding a slot marker stays text', () => {
  const name = '{{concepts}} {{meta}} {{count}} {{title}}';
  const html = readFileSync(buildBoard(makeConceptJob([{ ...conceptA(), name }, conceptB()])), 'utf8');
  assert.equal(html.split('<iframe').length - 1, 2);
  assert.equal(html.split('<article class="concept"').length - 1, 2);
  assert.ok(html.includes('<h2 class="c-name">' + name + '</h2>'));
  assert.ok(html.includes('style="--n: 2"'));
  assert.ok(html.includes('<title>Concepts: 독서 모임 job</title>'));
});

test('board opens without external resources and reads in light and dark', () => {
  const html = readFileSync(buildBoard(makeConceptJob([conceptA(), { ...conceptB(), colors: { ...conceptB().colors, accent: 'red; background:url(https://x.test/a.png)' } }])), 'utf8');
  assert.doesNotMatch(html, /(?:src|href)=["']?(?:https?:)?\/\//i);
  assert.doesNotMatch(html, /style="[^"]*url\(|@import|<link/i);
  assert.match(html, /color-scheme:\s*light dark/);
});

test('works when the job path contains spaces and Hangul', () => {
  const dir = makeConceptJob([{ ...conceptA(), id: '시안 하나' }, conceptB()]);
  const r = run(dir);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const board = r.stdout.trim();
  assert.equal(board, path.join(dir, 'concepts', 'index.html'));
  const srcs = [...readFileSync(board, 'utf8').matchAll(/<iframe[^>]*\ssrc="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(srcs.length, 2);
  for (const src of srcs) {
    assert.doesNotMatch(src, /[\s\p{Script=Hangul}]/u, src);
    assert.ok(existsSync(path.join(dir, 'concepts', decodeURIComponent(src))), src);
  }
});

test('CLI exits 1 with problem lines and writes no board', () => {
  const dir = makeConceptJob([conceptA()]);
  const r = run(dir);
  assert.equal(r.status, 1);
  assert.deepEqual(r.stdout.trim().split('\n'), ['expected 2 or 3 concepts, found 1']);
  assert.equal(existsSync(path.join(dir, 'concepts', 'index.html')), false);
});

test('CLI takes fixed axes from --fixed, else from direction.json', () => {
  const plain = makeConceptJob([conceptA(), sameTypeAndColorB()]);
  assert.equal(run(plain).status, 1);
  assert.equal(run(plain, '--fixed', 'typeVoice,colorAnchor').status, 0);
  const withDirection = makeConceptJob([conceptA(), sameTypeAndColorB()], { files: { 'direction.json': JSON.stringify({ accentColors: [], fixedAxes: ['typeVoice', 'colorAnchor'] }) } });
  assert.equal(run(withDirection).status, 0);
  assert.equal(run(withDirection, '--fixed', '').status, 1);
  const broken = makeConceptJob([conceptA(), conceptB()], { files: { 'direction.json': '{ not json' } });
  const b = run(broken);
  assert.equal(b.status, 1);
  assert.match(b.stdout, /direction\.json/);
  assert.equal(b.stderr, '');
});

test('CLI --extend checks a single concept', () => {
  assert.equal(run(makeConceptJob([conceptA()]), '--extend').status, 0);
  assert.equal(run(makeConceptJob([conceptA(), conceptB()]), '--extend').status, 1);
});

test('CLI exits 2 on bad usage', () => {
  const dir = makeConceptJob([conceptA(), conceptB()]);
  assert.equal(run().status, 2);
  assert.equal(run(dir, '--nope').status, 2);
  assert.equal(run(dir, '--fixed').status, 2);
  assert.equal(run(dir, dir).status, 2);
});

test('CLI exits 2 with one line when the job folder is missing or is a file', () => {
  const missing = path.join(os.tmpdir(), 'showpiece-no-such-job', '독서 모임');
  for (const args of [[missing], [missing, '--extend'], [missing, '--fixed', 'typeVoice']]) {
    const r = run(...args);
    assert.equal(r.status, 2, args.join(' '));
    assert.equal(r.stdout, '', args.join(' '));
    assert.equal(r.stderr, `job folder not found: ${missing}\n`, args.join(' '));
  }
  const file = path.join(makeConceptJob([conceptA(), conceptB()]), 'REFERENCES.md');
  const r = run(file);
  assert.equal(r.status, 2);
  assert.equal(r.stderr, `job folder not found: ${file}\n`);
});

test('the shipped concept.json template names every field and fails the check until filled', () => {
  const t = JSON.parse(readFileSync(path.join(SKILL, 'templates', 'concept.json'), 'utf8'));
  // commonPatterns is left out on purpose: the pattern scan adds it, and until then the board says "Not scanned".
  assert.deepEqual(Object.keys(t), ['id', 'name', 'oneLiner', 'axes', 'wow', 'references', 'borrowed', 'invented', 'fonts', 'colors']);
  assert.deepEqual(Object.keys(t.axes), ['layout', 'typeVoice', 'colorAnchor', 'wowType', 'density', 'motionLevel']);
  assert.deepEqual(Object.keys(t.fonts), ['display', 'body', 'label']);
  assert.deepEqual(Object.keys(t.colors), ['base', 'support', 'accent']);
  const p = problemsOf(makeConceptJob([{ ...t, id: 'a' }, { ...t, id: 'b' }]));
  for (const f of ['name', 'oneLiner', 'axes.layout', 'wowType', 'motionLevel', 'fonts.display', 'colors.accent']) assert.ok(p.includes(f), f);
  assert.match(p, /a: wow is empty/);
});
