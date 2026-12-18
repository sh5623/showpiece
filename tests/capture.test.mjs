import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';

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

// A local server whose /hang never answers. Page 'idle' never lets the network go idle, page 'stuck' never reaches load,
// /reset drops the connection without a response and /broken answers 500. hits counts the requests for each path,
// which shows how many times capture opened a page.
async function hangingServer() {
  const hits = {};
  const pages = {
    '/idle': '<!doctype html><title>idle</title><p>Drawn.</p><script>fetch("/hang")</script>',
    '/stuck': '<!doctype html><title>stuck</title><p>Waiting.</p><img src="/hang" alt="">',
    '/plain': '<!doctype html><title>plain</title><p>Nothing left open.</p>',
  };
  const server = createServer((req, res) => {
    hits[req.url] = (hits[req.url] ?? 0) + 1;
    if (req.url === '/hang') return; // keep the request open
    if (req.url === '/reset') return req.socket.destroy();
    if (req.url === '/broken') { res.writeHead(500); return res.end('no'); }
    const body = pages[req.url];
    if (!body) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': 'text/html' });
    res.end(body);
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const base = `http://127.0.0.1:${server.address().port}`;
  const close = () => { server.closeAllConnections(); return new Promise((done) => server.close(done)); };
  return { base, close, hits };
}

// Runs the CLI without blocking this process, so the server above can still answer it.
function runCli(args, env = {}) {
  return new Promise((done) => {
    const child = spawn(process.execPath, [script, ...args], { env: { ...process.env, ...env } });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => { stdout += d; });
    child.stderr.on('data', (d) => { stderr += d; });
    child.on('close', (status) => done({ status, stdout, stderr }));
  });
}

const SHORT_OPEN = { SHOWPIECE_OPEN_TIMEOUT_MS: '2000' };
const FALLBACK_NOTE = /network never went idle within 2 s; captured after the load event plus 6 s/;

browserTest('a page that never goes network-idle is captured after load plus 6 s, with one note on stderr', async (t) => {
  const srv = await hangingServer();
  t.after(srv.close);
  const out = tmp('fallback ok');
  const started = Date.now();
  const r = await runCli(['--url', `${srv.base}/idle`, '--out', out, '--widths', '1440,390'], SHORT_OPEN);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), join(out, 'manifest.json'));
  assert.match(r.stderr, FALLBACK_NOTE);
  assert.equal(r.stderr.trim().split('\n').length, 1);
  const m = JSON.parse(readFileSync(join(out, 'manifest.json'), 'utf8'));
  assert.deepEqual([...new Set(m.shots.map((s) => s.width))], [1440, 390]);
  assert.ok(m.shots.every((s) => s.waitUntil === 'load'), JSON.stringify(m.shots));
  for (const s of m.shots) assert.ok(existsSync(join(out, s.file)), s.file);
  // 1440: the networkidle open that times out, then the load open. 390 goes straight to the load open,
  // so there are 3 opens, not 4.
  assert.equal(srv.hits['/idle'], 3);
  // Each load open is followed by the 6 s wait.
  const took = Date.now() - started;
  assert.ok(took >= 2000 + 2 * 6000, String(took));
});

browserTest('a page that goes network-idle is opened once per width and its shots say networkidle', async (t) => {
  const srv = await hangingServer();
  t.after(srv.close);
  const out = tmp('idle ok');
  const r = await runCli(['--url', `${srv.base}/plain`, '--out', out, '--widths', '1440,390'], SHORT_OPEN);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stderr, '');
  const m = JSON.parse(readFileSync(join(out, 'manifest.json'), 'utf8'));
  assert.ok(m.shots.every((s) => s.waitUntil === 'networkidle'), JSON.stringify(m.shots));
  assert.equal(srv.hits['/plain'], 2);
});

browserTest('a page that never reaches load either still exits 4 when the fallback fails too', async (t) => {
  const srv = await hangingServer();
  t.after(srv.close);
  const r = await runCli(['--url', `${srv.base}/stuck`, '--out', tmp('fallback fails'), '--widths', '390'], SHORT_OPEN);
  assert.equal(r.status, 4);
  assert.match(r.stderr, /^Could not open .*\/stuck: .*Timeout/);
  assert.doesNotMatch(r.stderr, FALLBACK_NOTE);
  assert.doesNotMatch(r.stderr, /^\s+at /m);
  assert.equal(r.stderr.trim().split('\n').length, 1);
});

browserTest('errors that are not a timeout exit 4 at once, without the load fallback', async (t) => {
  const srv = await hangingServer();
  t.after(srv.close);
  const closed = await new Promise((done) => {
    const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => done(port)); });
  });
  for (const url of [`http://127.0.0.1:${closed}/`, `${srv.base}/broken`, `${srv.base}/reset`]) {
    const started = Date.now();
    const r = await runCli(['--url', url, '--out', tmp('no fallback'), '--widths', '390'], SHORT_OPEN);
    assert.equal(r.status, 4, url);
    assert.match(r.stderr, /^Could not open /, url);
    assert.doesNotMatch(r.stderr, FALLBACK_NOTE, url);
    assert.ok(Date.now() - started < 6000, `${url} took ${Date.now() - started} ms`);
  }
  // A dropped connection makes goto throw, and it is not a timeout, so the page is not opened a second time.
  assert.equal(srv.hits['/reset'], 1);
  assert.equal(srv.hits['/broken'], 1);
});
