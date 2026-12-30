import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { preview } from '../skills/showpiece/scripts/preview.mjs';
import { loadPlaywright } from '../skills/showpiece/scripts/lib/browser.mjs';
import { pack } from '../evals/blind/pack.mjs';

const cli = fileURLToPath(new URL('../skills/showpiece/scripts/preview.mjs', import.meta.url));
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'showpiece 시안 '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dir = join(root, 'concepts', '한 장');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'index.html'), `<!doctype html>
    <style>svg {display:block;width:400px} div {overflow:hidden;width:440px}
    @media(max-width:500px){div {width:210px} svg {width:240px}}</style>
    <div><svg id="instrument" viewBox="0 0 400 120">
      <text x="20" y="50" font-size="16">01:00</text>
      <circle cx="380" cy="90" r="12"/>
      <text display="none" font-size="9">hidden</text>
    </svg></div>
    <div><svg id="margin" viewBox="0 0 400 120">
      <rect x="10" y="10" width="200" height="100"/>
    </svg></div>
    <svg id="nested" viewBox="0 0 400 120">
      <g transform="scale(2)"><text y="20" font-size="10">Readable</text></g>
    </svg>
    <script>throw new Error('sample script error')</script>`);
  return root;
}

test('preview distinguishes scaled SVG labels and clipped artwork from unused margins', async (t) => {
  try { await loadPlaywright(); } catch (err) {
    if (err.code === 'NO_PLAYWRIGHT') return t.skip('playwright not installed');
    throw err;
  }
  const root = fixture(t);
  const [desktop, phone] = await preview(root);
  assert.deepEqual(desktop.findings, []);
  assert.deepEqual(phone.findings, [
    { label: '#instrument', issue: 'small-svg-text', examples: [{ text: '01:00', px: 9.6 }] },
    { label: '#instrument', issue: 'possible-svg-crop', edges: ['right'] },
  ]);
  for (const v of [desktop, phone]) {
    assert.deepEqual(v.errors, ['sample script error']);
    assert.equal(v.file, join(root, 'captures', 'concepts', '한 장', v.width + '.png'));
    const png = readFileSync(v.file);
    assert.equal(png.readUInt32BE(16), v.width);
    assert.equal(png.readUInt32BE(20), v.height);
  }
});

test('preview distinguishes missing browser, bad arguments and missing input', (t) => {
  const root = fixture(t);
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], {
    encoding: 'utf8', env: { ...process.env, SHOWPIECE_FORCE_NO_PLAYWRIGHT: '1' },
  });
  assert.equal(run().status, 2);
  assert.equal(run('--offline').status, 2);
  assert.equal(run(root, '--unknown').status, 2);
  assert.equal(run(root, '--expect').status, 2);
  assert.equal(run(root, '--expect', '--offline').status, 2);
  assert.equal(run(root, '--expect', '  ').status, 2);
  assert.equal(run(root, '--expect-id').status, 2);
  const result = run(root);
  assert.equal(result.status, 3);
  assert.match(result.stderr, /Playwright/);
  assert.equal(result.stdout, '');
  assert.equal(run(join(root, 'missing')).status, 4);
});

test('preview can check decision facts in both opening views without counting hidden copies', async (t) => {
  try { await loadPlaywright(); } catch (err) {
    if (err.code === 'NO_PLAYWRIGHT') return t.skip('playwright not installed');
    throw err;
  }
  const root = fixture(t);
  writeFileSync(join(root, 'concepts', '한 장', 'index.html'), `<!doctype html>
    <style>@media(max-width:500px){header{display:none}}</style>
    <header>보낸 사람 강민</header><button aria-label="숨은 이름">신청   마감</button>
    <p style="opacity:0">투명</p><p style="margin-top:1200px">다음 화면</p>
    <script>const name = '숨은 이름'</script>`);
  const args = ['강민', '신청 마감', '숨은 이름', '투명', '다음 화면'].flatMap((v) => ['--expect', v]);
  const run = spawnSync(process.execPath, [cli, root, '--offline', ...args], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  const [desktop, phone] = JSON.parse(run.stdout);
  const missing = (v) => v.findings.filter((f) => f.issue === 'check-first-view').map((f) => f.text);
  assert.deepEqual(missing(desktop), ['숨은 이름', '투명', '다음 화면']);
  assert.deepEqual(missing(phone), ['강민', '숨은 이름', '투명', '다음 화면']);
});

test('a matching navigation link cannot stand in for the form, including under a mobile overlay', async (t) => {
  try { await loadPlaywright(); } catch (err) {
    if (err.code === 'NO_PLAYWRIGHT') return t.skip('playwright not installed');
    throw err;
  }
  const root = fixture(t);
  writeFileSync(join(root, 'concepts', '한 장', 'index.html'), `<!doctype html>
    <a href="#join">Join</a><button id="buy">Buy</button><form id="join"><input></form>
    <style>@media(max-width:500px){form{margin-top:900px}button::after{content:none}aside{position:fixed;inset:0;background:white}}</style>
    <aside></aside>`);
  const args = [cli, root, '--offline', '--expect', 'Join', '--expect-id', 'join', '--expect-id', 'buy'];
  const result = spawnSync(process.execPath, args, {encoding:'utf8'});
  assert.equal(result.status, 0, result.stderr);
  const [wide, narrow] = JSON.parse(result.stdout);
  assert.deepEqual(wide.findings, []);
  assert.deepEqual(narrow.findings, [
    { issue:'check-first-element', id:'join', reason:'outside viewport' },
    { issue:'check-first-element', id:'buy', reason:'center covered' },
  ]);
});

test('offline preview renders local content and reports blocked requests without copying URLs', async (t) => {
  try { await loadPlaywright(); } catch (err) {
    if (err.code === 'NO_PLAYWRIGHT') return t.skip('playwright not installed');
    throw err;
  }
  const root = fixture(t);
  writeFileSync(join(root, 'concepts', '한 장', 'index.html'), `<!doctype html>
    <main>Local offer</main>
    <link rel="stylesheet" href="https://example.invalid/private.css?demo=1">
    <img src="https://example.invalid/cover.png">
    <script>if (navigator.onLine) throw new Error('still online')</script>`);
  const result = await preview(root, { offline: true });
  assert.equal(result.length, 2);
  for (const v of result) {
    assert.deepEqual(v.findings, [{ issue: 'offline-request', counts: { stylesheet: 1, image: 1 } }]);
    assert.deepEqual(v.errors, []);
    assert.ok(readFileSync(v.file).length > 100);
  }
  assert.doesNotMatch(JSON.stringify(result), /example\.invalid|private\.css|demo=1/);
});

test('a blind packet separates the assignment key, includes every concept and protects existing results', async (t) => {
  try { await loadPlaywright(); } catch (err) {
    if (err.code === 'NO_PLAYWRIGHT') return t.skip('playwright not installed');
    throw err;
  }
  const root = fixture(t);
  await preview(root);
  const source = join(root, 'captures', 'concepts', '한 장');
  const jobs = ['left', 'right'].map((name) => join(root, name));
  for (const job of jobs) {
    for (const id of ['a', 'b']) cpSync(source, join(job, 'captures', 'concepts', id), { recursive: true });
  }
  const output = join(root, 'packet');
  const review = await pack('K', output, jobs);
  assert.deepEqual(readdirSync(review).sort(), ['K1.png', 'K2.png', 'K3.png', 'K4.png', 'protocol.md']);
  const assigned = JSON.parse(readFileSync(join(output, 'key.json'), 'utf8'));
  assert.deepEqual(Object.keys(assigned), ['K1', 'K2', 'K3', 'K4']);
  assert.deepEqual(Object.values(assigned).map((v) => join(v.job, v.concept)).sort(),
    jobs.flatMap((j) => ['a', 'b'].map((id) => join(j, id))).sort());
  await assert.rejects(pack('K', output, jobs), { code: 'EEXIST' });
  await assert.rejects(pack('K', output, [jobs[0], jobs[0]]), /distinct/);
});
