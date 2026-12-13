import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

const here = dirname(fileURLToPath(import.meta.url));
const scripts = join(here, '..', 'skills', 'showpiece', 'scripts');
const script = join(scripts, 'measure.mjs');
const { measure } = await import(pathToFileURL(script).href);
const { loadPlaywright } = await import(pathToFileURL(join(scripts, 'lib', 'browser.mjs')).href);
const { DIRECTION_DEFAULTS } = await import(pathToFileURL(join(scripts, 'gate.mjs')).href);
const fileUrl = (name) => pathToFileURL(join(here, 'fixtures', 'pages', name)).href;

const IDS = ['contrast-body', 'contrast-large', 'heading-ratio', 'heading-line-height', 'font-family-count', 'accent-area', 'motion-duration', 'tap-target', 'overflow-x', 'reduced-motion'];
const TEXT_IDS = ['contrast-body', 'contrast-large', 'heading-ratio', 'heading-line-height', 'font-family-count'];

let hasPlaywright = true;
try { await loadPlaywright(); } catch { hasPlaywright = false; }

const dirs = [];
const tmp = () => {
  const d = mkdtempSync(join(tmpdir(), 'showpiece-measure-'));
  dirs.push(d);
  return d;
};
test.after(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

const browserTest = (name, fn) =>
  test(name, { timeout: 120000 }, async (t) => {
    if (!hasPlaywright) return t.skip('playwright not installed');
    await fn(t);
  });

const byId = (r) => Object.fromEntries(r.checks.map((c) => [c.id, c]));
const flagged = (r) => r.checks.filter((c) => c.status === 'needs-reason').map((c) => c.id);

// Every report has the same ten checks, valid statuses and no NaN or Infinity anywhere.
function assertReport(r, url) {
  assert.equal(r.url, url);
  assert.ok(!Number.isNaN(Date.parse(r.measuredAt)), r.measuredAt);
  assert.deepEqual(r.checks.map((c) => c.id), IDS);
  for (const c of r.checks) {
    assert.deepEqual(Object.keys(c).sort(), ['detail', 'id', 'status', 'threshold', 'value', 'width']);
    assert.ok(['pass', 'needs-reason', 'n/a'].includes(c.status), c.id + ': ' + c.status);
    assert.ok(c.width === null || Number.isFinite(c.width), c.id + '.width = ' + c.width);
    for (const k of ['value', 'threshold']) {
      assert.ok(c[k] === null || typeof c[k] === 'string' || Number.isFinite(c[k]), c.id + '.' + k + ' = ' + c[k]);
    }
    assert.equal(typeof c.detail, 'string');
    assert.ok(c.detail.length > 0, c.id + ' has an empty detail');
  }
}

browserTest('good.html passes every applicable check', async () => {
  const url = fileUrl('good.html');
  const r = await measure({ url, direction: { accentColors: ['#e11d48'] } });
  assertReport(r, url);
  assert.deepEqual(flagged(r), []);
  // every check applies to this page, so none should fall back to n/a
  assert.deepEqual(r.checks.filter((c) => c.status !== 'pass').map((c) => c.id), []);
  const c = byId(r);
  assert.equal(c['heading-ratio'].width, 1440);
  assert.equal(c['tap-target'].width, 390);
  assert.equal(c['overflow-x'].width, 390);
});

browserTest('bad.html is flagged on each rule it breaks', async () => {
  // bad.html: #999 on #fff body, h1 24px / body 16px, five font families, 800ms button transition,
  // a 20x20 button, a 600px fixed width at 390, half the first screen in the accent colour, a looping spinner
  const r = await measure({ url: fileUrl('bad.html'), direction: { accentColors: ['#7c3aed'] } });
  const ids = flagged(r);
  for (const id of ['contrast-body', 'heading-ratio', 'font-family-count', 'motion-duration', 'tap-target', 'overflow-x', 'accent-area']) assert.ok(ids.includes(id), id);
  for (const id of ['contrast-large', 'heading-line-height', 'reduced-motion']) assert.ok(ids.includes(id), id);
  const c = byId(r);
  assert.equal(c['contrast-body'].value, 2.84);
  assert.equal(c['heading-ratio'].value, 1.5);
  assert.equal(c['font-family-count'].value, 5);
  assert.equal(c['motion-duration'].value, 800);
  assert.equal(c['tap-target'].value, '20x20');
  assert.equal(c['overflow-x'].value, 600);
  assert.equal(c['overflow-x'].threshold, 390);
  assert.ok(c['accent-area'].value >= 0.45 && c['accent-area'].value <= 0.55, String(c['accent-area'].value));
});

browserTest('direction overrides defaults: headingRatioMin 2 lets a quiet heading pass', async () => {
  // late-font.html is a quiet page: h1 40px over 16px body text, a ratio of 2.5
  const url = fileUrl('late-font.html');
  const strict = byId(await measure({ url, widths: [1440] }));
  assert.equal(strict['heading-ratio'].status, 'needs-reason');
  assert.equal(strict['heading-ratio'].threshold, 4);
  const quiet = byId(await measure({ url, widths: [1440], direction: { accentColors: [], headingRatioMin: 2, motionMaxMs: 300 } }));
  assert.equal(quiet['heading-ratio'].status, 'pass');
  assert.equal(quiet['heading-ratio'].value, 2.5);
  assert.equal(quiet['heading-ratio'].threshold, 2);
  assert.equal(quiet['motion-duration'].threshold, 300);
  assert.equal(quiet['heading-line-height'].threshold, DIRECTION_DEFAULTS.headingLineHeightMax);
});

browserTest('missing direction and missing optional fields fall back to defaults without throwing', async () => {
  const url = fileUrl('good.html');
  for (const direction of [undefined, {}, { accentColors: null, headingRatioMin: 'big', motionMaxMs: null, widths: [] }]) {
    const r = await measure({ url, direction });
    assertReport(r, url);
    const c = byId(r);
    assert.equal(c['heading-ratio'].threshold, DIRECTION_DEFAULTS.headingRatioMin);
    assert.equal(c['heading-line-height'].threshold, DIRECTION_DEFAULTS.headingLineHeightMax);
    assert.equal(c['motion-duration'].threshold, DIRECTION_DEFAULTS.motionMaxMs);
    assert.equal(c['accent-area'].threshold, DIRECTION_DEFAULTS.accentAreaWarn);
    assert.equal(c['accent-area'].status, 'n/a');
    assert.equal(c['tap-target'].width, 390, 'default widths include 390');
    assert.equal(c['heading-ratio'].width, 1440, 'default widths include 1440');
    assert.deepEqual(flagged(r), []);
  }
});

browserTest('dark.html: light text on dark background is measured correctly (passes)', async () => {
  const url = fileUrl('dark.html');
  const r = await measure({ url, direction: { accentColors: ['#fbbf24'] } });
  assertReport(r, url);
  assert.deepEqual(flagged(r), []);
  const c = byId(r);
  assert.equal(c['contrast-body'].status, 'pass');
  assert.ok(c['contrast-body'].value > 10, String(c['contrast-body'].value));
  assert.equal(c['contrast-large'].status, 'pass');
  // the strip on a gradient is left out of contrast and counted in the detail
  assert.match(c['contrast-body'].detail, /1 text element\(s\) over a background image or gradient were left out/);
});

browserTest('no-text.html: text checks are n/a, nothing throws, no NaN in values', async () => {
  const url = fileUrl('no-text.html');
  const r = await measure({ url, direction: { accentColors: ['#f97316'] } });
  assertReport(r, url);
  const c = byId(r);
  for (const id of TEXT_IDS) assert.equal(c[id].status, 'n/a', id);
  for (const id of ['motion-duration', 'tap-target']) assert.equal(c[id].status, 'n/a', id);
  assert.equal(c['accent-area'].status, 'pass');
  assert.ok(c['accent-area'].value > 0, String(c['accent-area'].value));
  assert.equal(c['overflow-x'].status, 'pass');
  assert.equal(c['reduced-motion'].status, 'pass');
});

browserTest('late-font.html: measures after web fonts settle (font-family-count sees the web font)', async () => {
  const url = fileUrl('late-font.html');
  const r = await measure({ url, widths: [1440] });
  assertReport(r, url);
  const f = byId(r)['font-family-count'];
  assert.equal(f.status, 'pass');
  assert.equal(f.value, 1);
  assert.match(f.detail, /Late Serif/);
  assert.doesNotMatch(f.detail, /monospace/);
});

browserTest('widths without 390 mark tap-target and overflow-x as n/a', async () => {
  const url = fileUrl('bad.html');
  for (const opts of [{ widths: [1440], direction: { accentColors: [] } }, { direction: { accentColors: [], widths: [1440] } }]) {
    const r = await measure({ url, ...opts });
    assertReport(r, url);
    const c = byId(r);
    for (const id of ['tap-target', 'overflow-x']) {
      assert.equal(c[id].status, 'n/a', id);
      assert.equal(c[id].width, null, id);
    }
  }
});

browserTest('widths without 1440 mark heading-ratio and heading-line-height as n/a', async () => {
  const url = fileUrl('bad.html');
  const c = byId(await measure({ url, widths: [390] }));
  for (const id of ['heading-ratio', 'heading-line-height']) assert.equal(c[id].status, 'n/a', id);
  assert.equal(c['tap-target'].status, 'needs-reason');
});

browserTest('empty accentColors marks accent-area n/a', async () => {
  const c = byId(await measure({ url: fileUrl('bad.html'), widths: [1440], direction: { accentColors: [] } }));
  assert.equal(c['accent-area'].status, 'n/a');
  assert.equal(c['accent-area'].value, null);
});

browserTest('accentColors accept any CSS colour string and unreadable ones are ignored', async () => {
  const c = byId(await measure({ url: fileUrl('bad.html'), widths: [1440], direction: { accentColors: ['rgb(124 58 237)', 'not-a-colour'] } }));
  assert.equal(c['accent-area'].status, 'needs-reason');
  assert.ok(c['accent-area'].value >= 0.45, String(c['accent-area'].value));
  assert.match(c['accent-area'].detail, /not-a-colour/);
});

browserTest('CLI prints a table, writes --out JSON, exits 0 even with needs-reason', () => {
  const dir = join(tmp(), '독서 모임');
  mkdirSync(dir, { recursive: true });
  const directionFile = join(dir, 'direction.json');
  writeFileSync(directionFile, JSON.stringify({ accentColors: ['#7c3aed'] }));
  const out = join(dir, 'reports', 'measure.json');
  const url = fileUrl('bad.html');
  const r = spawnSync(process.execPath, [script, '--url', url, '--direction', directionFile, '--out', out, '--widths', '1440,390'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^check\s+width\s+status\s+value\s+threshold\s+detail$/m);
  for (const id of IDS) assert.match(r.stdout, new RegExp('^' + id + '\\s', 'm'), id);
  assert.match(r.stdout, /^accent-area\s+\d+\s+needs-reason\s/m);
  const report = JSON.parse(readFileSync(out, 'utf8'));
  assertReport(report, url);
  assert.ok(flagged(report).includes('overflow-x'));
});

test('CLI exits 2 on bad usage or an unreadable direction file', () => {
  const url = fileUrl('good.html');
  for (const args of [[], ['--url'], ['--url', url, '--widths', 'wide'], ['--url', url, '--direction', join(tmp(), 'missing.json')], ['--url', url, '--nope']]) {
    const r = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
    assert.equal(r.status, 2, args.join(' ') + ' -> ' + r.stderr);
    assert.match(r.stderr, /usage:/);
  }
});

test('CLI exits 3 with install guidance and no stack trace when playwright cannot be loaded', () => {
  const r = spawnSync(process.execPath, [script, '--url', fileUrl('good.html')], {
    encoding: 'utf8',
    env: { ...process.env, SHOWPIECE_FORCE_NO_PLAYWRIGHT: '1' },
  });
  assert.equal(r.status, 3);
  assert.match(r.stderr, /npx playwright install/);
  assert.doesNotMatch(r.stderr, /^\s+at /m);
  assert.equal(r.stderr.trim().split('\n').length, 1);
});

browserTest('CLI exits 4 when the URL cannot be opened', () => {
  const r = spawnSync(process.execPath, [script, '--url', 'file:///nope.html'], { encoding: 'utf8' });
  assert.equal(r.status, 4);
  assert.doesNotMatch(r.stderr, /^\s+at /m);
});
