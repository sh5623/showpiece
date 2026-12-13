import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';

const here = dirname(fileURLToPath(import.meta.url));
const script = join(here, '..', 'skills', 'showpiece', 'scripts', 'capture.mjs');
const { capture } = await import(pathToFileURL(script).href);
const { loadPlaywright, explain } = await import(
  pathToFileURL(join(here, '..', 'skills', 'showpiece', 'scripts', 'lib', 'browser.mjs')).href
);
const fileUrl = (name) => pathToFileURL(join(here, 'fixtures', 'pages', name)).href;

let hasPlaywright = true;
try { await loadPlaywright(); } catch { hasPlaywright = false; }

const dirs = [];
const tmp = (label) => {
  const base = mkdtempSync(join(tmpdir(), 'showpiece-cap-'));
  dirs.push(base);
  return join(base, label); // label may contain spaces
};
test.after(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

const browserTest = (name, fn) =>
  test(name, { timeout: 120000 }, async (t) => {
    if (!hasPlaywright) return t.skip('playwright not installed');
    await fn(t);
  });

browserTest('writes full + 8 step shots per width and a manifest', async () => {
  const out = tmp('cap one');
  const m = await capture({ url: fileUrl('long.html'), out, widths: [1440, 390] });
  assert.equal(m.shots.filter((s) => s.kind === 'full').length, 2);
  assert.equal(m.shots.filter((s) => s.kind === 'step' && s.width === 390).length, 8);
  for (const s of m.shots) assert.ok(existsSync(join(out, s.file)), s.file);
  assert.deepEqual(JSON.parse(readFileSync(join(out, 'manifest.json'), 'utf8')), m);
  assert.ok(m.shots.some((s) => s.file === '1440/step-01.png'));
});

browserTest('step shots advance: scrollY strictly increases and the last is near the bottom', async () => {
  const m = await capture({ url: fileUrl('long.html'), out: tmp('adv'), widths: [1440] });
  const ys = m.shots.filter((s) => s.kind === 'step').map((s) => s.scrollY);
  for (let i = 1; i < ys.length; i++) assert.ok(ys[i] > ys[i - 1], ys.join(','));
  const maxScroll = 4000 - 900;
  assert.ok(ys.at(-1) >= maxScroll - 50, String(ys.at(-1)));
});

browserTest('reducedMotion adds a second set under <width>-reduced', async () => {
  const out = tmp('red');
  const m = await capture({ url: fileUrl('long.html'), out, widths: [390], reducedMotion: true });
  const red = m.shots.filter((s) => s.reducedMotion);
  assert.equal(red.length, 9);
  assert.ok(red.every((s) => s.file.startsWith('390-reduced/') && existsSync(join(out, s.file))));
  assert.equal(m.shots.filter((s) => !s.reducedMotion).length, 9);
});

browserTest('dense range adds shots every 100px, capped at 30', async () => {
  const m = await capture({ url: fileUrl('long.html'), out: tmp('dense'), widths: [390], dense: { from: 0, to: 5000 } });
  assert.equal(m.shots.filter((s) => s.kind === 'dense').length, 30);
  const small = await capture({ url: fileUrl('long.html'), out: tmp('dense2'), widths: [390], dense: { from: 200, to: 600 } });
  assert.equal(small.shots.filter((s) => s.kind === 'dense').length, 5);
});

browserTest('a page shorter than the viewport yields one step shot, not eight duplicates', async () => {
  const m = await capture({ url: fileUrl('short.html'), out: tmp('short'), widths: [1440] });
  assert.equal(m.shots.filter((s) => s.kind === 'step').length, 1);
});

test('CLI exits 3 with install guidance and no stack trace when playwright cannot be loaded', () => {
  const r = spawnSync(process.execPath, [script, '--url', fileUrl('short.html'), '--out', tmp('no pw')], {
    encoding: 'utf8',
    env: { ...process.env, SHOWPIECE_FORCE_NO_PLAYWRIGHT: '1' },
  });
  assert.equal(r.status, 3);
  assert.match(r.stderr, /npx playwright install/);
  assert.match(r.stderr, /npm i -D playwright/);
  assert.doesNotMatch(r.stderr, /^\s+at /m);
  assert.equal(r.stderr.trim().split('\n').length, 1);
});

test('explain gives one paragraph for each missing piece', () => {
  for (const code of ['NO_PLAYWRIGHT', 'NO_BROWSER']) {
    const text = explain(Object.assign(new Error('x'), { code }));
    assert.match(text, /npx playwright install chromium/);
    assert.ok(!text.includes('\n'));
  }
});

test('CLI exits 2 on bad usage', () => {
  const r = spawnSync(process.execPath, [script, '--out', tmp('u')], { encoding: 'utf8' });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /usage:/);
});

browserTest('CLI exits 4 when the URL cannot be opened', () => {
  const r = spawnSync(process.execPath, [script, '--url', 'file:///nope.html', '--out', tmp('bad')], { encoding: 'utf8' });
  assert.equal(r.status, 4);
  assert.doesNotMatch(r.stderr, /^\s+at /m);
});

browserTest('CLI succeeds and prints the manifest path', () => {
  const out = tmp('cli ok');
  const r = spawnSync(process.execPath, [script, '--url', fileUrl('short.html'), '--out', out, '--widths', '390'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), join(out, 'manifest.json'));
});
