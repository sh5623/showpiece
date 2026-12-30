import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkConcepts, buildBoard } from '../skills/showpiece/scripts/concepts-check.mjs';
import { BRIEF_HEADINGS } from '../skills/showpiece/scripts/gate.mjs';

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
  tradeoff: { gain: 'Progress is readable at a glance.', cost: 'The first view looks like a spreadsheet.' },
  implementationRisk: { assets: [], approximations: [] },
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
const escapeForHtml = (s) => s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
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
  for (const label of ['Signature move', 'Color', 'Type', 'Six axes', 'What is new', 'Borrowed from', 'Trade-off', 'Build risk', 'Common patterns']) {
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
  const name = '{{concepts}} {{meta}} {{count}} {{title}} {{comparison}}';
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
  // implementationRisk is left out too: an empty list is an answer ("None"), so the template must not give one.
  assert.deepEqual(Object.keys(t), ['id', 'name', 'oneLiner', 'axes', 'wow', 'references', 'borrowed', 'invented', 'tradeoff', 'fonts', 'colors']);
  assert.deepEqual(Object.keys(t.tradeoff), ['gain', 'cost']);
  assert.deepEqual(Object.keys(t.axes), ['layout', 'typeVoice', 'colorAnchor', 'wowType', 'density', 'motionLevel']);
  assert.deepEqual(Object.keys(t.fonts), ['display', 'body', 'label']);
  assert.deepEqual(Object.keys(t.colors), ['base', 'support', 'accent']);
  const p = problemsOf(makeConceptJob([{ ...t, id: 'a' }, { ...t, id: 'b' }]));
  for (const f of ['name', 'oneLiner', 'axes.layout', 'wowType', 'motionLevel', 'fonts.display', 'colors.accent']) assert.ok(p.includes(f), f);
  assert.match(p, /a: wow is empty/);
});

// ---- trade-off, build risk and the comparison ----

const comparison = (over = {}) => ({
  criteria: {
    purpose: { lead: 'c', why: 'The first view lets a member tick a chapter.' },
    hierarchy: { lead: 'a', why: 'One heading, one table, one button.' },
    brand: { lead: ['b', 'c'], why: 'Both read as a book club, a from its type and c from its shelf.' },
    buildRisk: { lead: null, why: 'None of the three needs an asset, so there is nothing to tell them apart.' },
  },
  recommendation: {
    concept: 'c',
    because: 'The brief puts trying the club before reading about it.',
    switchTo: [{ concept: 'a', when: 'the club mostly opens the page to check progress' }],
  },
  ...over,
});
const withComparison = (value, concepts = [conceptA(), conceptB(), conceptC()]) =>
  makeConceptJob(concepts, { files: { 'concepts/comparison.json': typeof value === 'string' ? value : JSON.stringify(value, null, 2) } });

const brief = BRIEF_HEADINGS.map((h) => `## ${h}\nA book club.\n`).join('');
function readyJob({ a = {}, compare = true, references, files = {} } = {}) {
  const concepts = [conceptA(), conceptB(), conceptC()].map((c) => ({ ...c, commonPatterns: [] }));
  Object.assign(concepts[0], a);
  return makeConceptJob(concepts, {
    references: references ?? '## Adopted\n' + concepts.flatMap((c) => c.references).map((id) => `### ${id}\nOur idea.\n`).join(''),
    files: { 'BRIEF.md': brief, ...(compare ? { 'concepts/comparison.json': JSON.stringify(comparison()) } : {}), ...files },
  });
}

test('--ready needs the brief, comparison and decision evidence, leaving drafts intact on failure', () => {
  const job = readyJob({ compare: false, a: { tradeoff: { cost: '   ' }, implementationRisk: { assets: [''] } } });
  const draft = run(job);
  assert.equal(draft.status, 0);
  const before = readFileSync(draft.stdout.trim(), 'utf8');
  const result = run(job, '--ready');
  assert.equal(result.status, 1);
  for (const field of ['comparison.json', 'tradeoff.gain', 'tradeoff.cost', 'implementationRisk.assets', 'implementationRisk.approximations']) {
    assert.ok(result.stdout.includes(field), field);
  }
  assert.equal(readFileSync(draft.stdout.trim(), 'utf8'), before);
  assert.match(problemsOf(readyJob({ files: { 'BRIEF.md': '' } }), { ready: true }), /BRIEF.md#Product verb/);
});

test('--ready matches references to adopted cards and keeps the offline path honest', () => {
  const bad = readyJob({ references: '## Adopted\n### R1\nA real card.\n<!-- ### r2 -->\n' });
  const problems = problemsOf(bad, { ready: true });
  assert.doesNotMatch(problems, /"r1"/);
  assert.match(problems, /"r2" has no card/);
  assert.match(problemsOf(readyJob({ references: CARDS.replace('_TODO_', 'None.') }), { ready: true }), /not both/);
});

test('a documented shortage keeps real cards and still checks coverage, membership and overlap', () => {
  function inspect(cards, assignments, reason = 'Only the local captures were accessible.') {
    const refs = cards.map((name) => `### ${name}\n- From: user\n- Principle: Show the shared selection.\n`);
    const job = makeConceptJob([conceptA(), conceptB(), conceptC()].map((c, i) => ({
      ...c, references: assignments[i], commonPatterns: [],
    })), {
      references: `## Adopted\n${refs.join('')}\n## Limited access\n${reason}\n`,
      files: { 'BRIEF.md': brief, 'concepts/comparison.json': JSON.stringify(comparison()) },
    });
    return problemsOf(job, { ready: true });
  }
  assert.equal(inspect(['책장'], [[], ['책장'], []]), '');
  assert.equal(inspect(['r1', 'r2', 'r3', 'r4'], [['r1'], ['r2'], ['r3', 'r4']]), '');
  assert.match(inspect(['r1'], [[], [], []]), /unused/);
  assert.match(inspect(['r1'], [['r1'], ['fabricated'], []]), /has no card/);
  assert.match(inspect(['r1'], [['r1'], [' R1 '], []]), /share references/);
  assert.match(inspect(['r1', 'r2', 'r3'], [['r1', 'r2'], ['r3'], []]), /c: needs at least 1 reference/);
  assert.match(inspect(['r1'], [['r1'], [], []], '<!-- reason -->\n_TODO_'), /needs at least 2 references/);
  assert.match(inspect(['r1', 'r2', 'r3', 'r4', 'r5', 'r6'], [['r1'], ['r2'], ['r3']]), /needs at least 2 references/);
  assert.match(inspect([], [[], [], []]), /MISSING REFERENCES.md#Adopted/);
});

test('--ready checks the actual scan against the record and rejects an empty preview', () => {
  const job = readyJob({ files: {
    'concepts/a/index.html': readFileSync(path.join(SKILL, '../../tests/fixtures/slop/gradient-text.hit.html'), 'utf8'),
    'concepts/b/index.html': '  ',
  } });
  const result = run(job, '--ready');
  assert.equal(result.status, 1);
  assert.match(result.stdout, /a: set commonPatterns.*gradient-text/);
  assert.match(result.stdout, /b: index.html/);
  assert.ok(!existsSync(path.join(job, 'concepts', 'index.html')));
});

test('--ready checks ids, embeds each document safely and supports one concept on Extend', () => {
  const job = readyJob({ files: { 'concepts/a/index.html': '<p>"</iframe><script>window.x=1</script>{{title}}</p>' } });
  const result = run('--ready', job);
  assert.equal(result.status, 0, result.stdout);
  const html = readFileSync(result.stdout.trim(), 'utf8');
  assert.equal(html.split('<iframe srcdoc=').length - 1, 3);
  assert.ok(html.includes('&lt;/iframe&gt;&lt;script&gt;window.x=1&lt;/script&gt;{{title}}'));
  assert.ok(!html.includes('<script>window.x=1'));
  writeFileSync(path.join(job, 'concepts/a/concept.json'), JSON.stringify({ ...conceptA(), id: 'b', commonPatterns: [] }));
  assert.match(problemsOf(job, { ready: true }), /duplicate concept id/);
  const single = makeConceptJob([{ ...conceptA(), references: [], tradeoff: undefined }], { references: NO_REFS, files: { 'BRIEF.md': brief } });
  const extend = run(single, '--extend', '--ready');
  assert.equal(extend.status, 0, extend.stdout);
  const page = readFileSync(extend.stdout.trim(), 'utf8');
  assert.ok(page.includes('<iframe srcdoc='));
  assert.ok(!page.includes('href="#comparison"'));
});

test('trade-off and build risk tell a missing key from an empty list, each part on its own', () => {
  const dir = makeConceptJob([
    { ...conceptA(), tradeoff: { gain: 'Fast to <read>.' }, implementationRisk: { assets: ['A film of the <club>'] } },
    { ...conceptB(), tradeoff: undefined, implementationRisk: undefined },
  ]);
  assert.equal(checkConcepts(dir).ok, true, 'neither field is enforced');
  const html = readFileSync(buildBoard(dir), 'utf8');
  const [, a, b] = html.split('<article class="concept"');
  // A: gain written, cost missing; assets listed, approximations missing.
  assert.ok(a.includes('Fast to &lt;read&gt;.') && !a.includes('<read>'));
  assert.ok(a.includes('<li>A film of the &lt;club&gt;</li>'));
  assert.equal(a.split('Not filled').length - 1, 2);
  assert.ok(!a.includes('class="none"'));
  // B: nothing written at all.
  assert.equal(b.split('Not filled').length - 1, 4);
  // An empty list is an answer.
  const none = readFileSync(buildBoard(makeConceptJob([conceptA(), conceptB()])), 'utf8');
  assert.equal(none.split('<span class="none">None</span>').length - 1, 4);
  assert.ok(!none.includes('Not filled'));
});

test('without comparison.json the check passes and the board says the concepts were not compared', () => {
  const dir = makeConceptJob([conceptA(), conceptB(), conceptC()]);
  assert.equal(checkConcepts(dir).ok, true);
  const html = readFileSync(buildBoard(dir), 'utf8');
  assert.equal(html.split('<section class="compare"').length - 1, 1);
  assert.ok(html.includes('Not compared'));
  assert.ok(html.indexOf('<section class="compare"') > html.lastIndexOf('<article class="concept"'), 'the comparison sits under the columns');
});

test('a filled comparison.json is shown under the columns with its recommendation and switch conditions', () => {
  const dir = withComparison(comparison());
  assert.deepEqual(checkConcepts(dir).problems, []);
  const html = readFileSync(buildBoard(dir), 'utf8');
  const from = html.indexOf('<section class="compare"');
  const cmp = html.slice(from, html.indexOf('</section>', from));
  for (const text of ["Serves the screen's purpose", 'Clearest hierarchy', 'Most this brand', 'Lowest build risk', 'The first view lets a member tick a chapter.', 'Recommendation', 'The brief puts trying the club before reading about it.', 'the club mostly opens the page to check progress']) {
    assert.ok(cmp.includes(escapeForHtml(text)), text);
  }
  assert.ok(cmp.includes('Equal'), 'a tie is shown as a tie');
  assert.ok(cmp.includes('Undecided'), 'a withheld judgment is shown as one');
  assert.ok(!cmp.includes('Not compared'));
  // Leads are never added up into a score.
  assert.doesNotMatch(cmp, /\b\d+\s*(?:\/|of)\s*4\b|\bscore\b|\btotal\b/i);
});

test('comparison.json text is escaped on the board', () => {
  const c = comparison();
  c.criteria.purpose.why = '<b>bold</b>';
  c.recommendation.because = '<script>x</script>';
  c.recommendation.switchTo[0].when = '<i>when</i>';
  const html = readFileSync(buildBoard(withComparison(c)), 'utf8');
  for (const raw of ['<b>bold', '<script>x', '<i>when']) assert.ok(!html.includes(raw), raw);
  assert.ok(html.includes('&lt;b&gt;bold&lt;/b&gt;'));
});

test('a comparison.json that is there is checked strictly', () => {
  assert.match(problemsOf(withComparison('{ not json')), /concepts\/comparison\.json is not valid JSON/);
  assert.match(problemsOf(withComparison('[]')), /concepts\/comparison\.json is not valid JSON/);

  const unknown = comparison();
  unknown.recommendation.concept = 'z';
  assert.match(problemsOf(withComparison(unknown)), /comparison\.json: recommendation\.concept "z" is not a concept \(use one of: a, b, c\)/);

  const noSwitch = comparison();
  noSwitch.recommendation.switchTo = [];
  assert.match(problemsOf(withComparison(noSwitch)), /comparison\.json: recommendation\.switchTo is empty/);
  delete noSwitch.recommendation.switchTo;
  assert.match(problemsOf(withComparison(noSwitch)), /comparison\.json: recommendation\.switchTo is empty/);

  const switchToSelf = comparison();
  switchToSelf.recommendation.switchTo = [{ concept: 'c', when: 'never' }];
  assert.match(problemsOf(withComparison(switchToSelf)), /recommendation\.switchTo\[0\]\.concept is the recommended concept/);

  const noWhen = comparison();
  noWhen.recommendation.switchTo = [{ concept: 'a', when: ' ' }];
  assert.match(problemsOf(withComparison(noWhen)), /recommendation\.switchTo\[0\]\.when is missing/);

  const noBecause = comparison();
  noBecause.recommendation.because = '';
  assert.match(problemsOf(withComparison(noBecause)), /recommendation\.because is missing/);

  const noRow = comparison();
  delete noRow.criteria.brand;
  assert.match(problemsOf(withComparison(noRow)), /comparison\.json: criteria\.brand is missing/);

  const noWhy = comparison();
  noWhy.criteria.hierarchy.why = '';
  assert.match(problemsOf(withComparison(noWhy)), /criteria\.hierarchy\.why is missing/);

  const badLead = comparison();
  badLead.criteria.purpose.lead = 'z';
  assert.match(problemsOf(withComparison(badLead)), /criteria\.purpose\.lead names "z", which is not a concept/);

  const noLead = comparison();
  delete noLead.criteria.purpose.lead;
  assert.match(problemsOf(withComparison(noLead)), /criteria\.purpose\.lead is missing/);

  const oneWayTie = comparison();
  oneWayTie.criteria.brand.lead = ['b'];
  assert.match(problemsOf(withComparison(oneWayTie)), /criteria\.brand\.lead: a tie names at least two concepts/);
});

test('CLI exits 1 on a bad comparison.json and writes no board', () => {
  const dir = withComparison('{ not json');
  const r = run(dir);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /concepts\/comparison\.json is not valid JSON/);
  assert.ok(!existsSync(path.join(dir, 'concepts', 'index.html')));
});

test('extend path leaves the comparison out and does not check it', () => {
  const dir = withComparison('{ not json', [conceptA()]);
  assert.deepEqual(checkConcepts(dir, { extend: true }).problems, []);
  assert.ok(!readFileSync(buildBoard(dir), 'utf8').includes('<section class="compare"'));
});

test('the shipped comparison.json template names the four questions and fails the check until filled', () => {
  const raw = readFileSync(path.join(SKILL, 'templates', 'comparison.json'), 'utf8');
  const t = JSON.parse(raw);
  assert.deepEqual(Object.keys(t), ['criteria', 'recommendation']);
  assert.deepEqual(Object.keys(t.criteria), ['purpose', 'hierarchy', 'brand', 'buildRisk']);
  assert.deepEqual(Object.keys(t.recommendation), ['concept', 'because', 'switchTo']);
  const p = problemsOf(withComparison(raw));
  for (const s of ['criteria.purpose.lead', 'criteria.buildRisk.why', 'recommendation.concept', 'recommendation.because', 'recommendation.switchTo']) assert.ok(p.includes(s), s);
});
