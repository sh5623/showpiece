import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { proof } from '../skills/showpiece/scripts/proof.mjs';
import { launchChromium, loadPlaywright } from '../skills/showpiece/scripts/lib/browser.mjs';

const cli = fileURLToPath(new URL('../skills/showpiece/scripts/proof.mjs', import.meta.url));
const read = (file) => readFileSync(file, 'utf8');
function fixture(t, plan = true) {
  const root = mkdtempSync(join(tmpdir(), 'private proof '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const id of ['a','b']) {
    const dir = join(root, 'concepts', id);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.html'), `<!doctype html><style>
      @media(max-width:500px){#stock{margin-top:1000px}}
      button{height:48px}#obstacle{position:absolute;inset:8px;width:112px;height:48px}
      </style><button>Other</button><div id="obstacle"></div>
      <button style="margin-left:160px" id="choose" onclick="stock.innerText='Sold out'">Lake</button>
      <p id="stock">Available</p>`);
  }
  if (plan) writeFileSync(join(root, 'behavior.json'), JSON.stringify({ version: 1, scenarios: [{
    name: 'Try </script><script>window.injected=true</script>',
    steps: [{expect:'#stock',text:'Available'}, {click:'#choose'}, {expect:'#stock',text:'Sold out'}],
  }] }));
  return root;
}

test('proof refuses invalid plans before launch and distinguishes a missing browser from a bad command', async (t) => {
  const root = fixture(t);
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], {
    encoding:'utf8', env:{ ...process.env, SHOWPIECE_FORCE_NO_PLAYWRIGHT:'1' },
  });
  assert.equal(run().status, 2);
  assert.equal(run(root,'--url').status, 2);
  assert.equal(run(root).status, 3);
  writeFileSync(join(root,'behavior.json'), '{}');
  await assert.rejects(proof(root), /scenarios/);
  assert.ok(!existsSync(join(root,'captures')));
});

const browserTest = (name, fn) => test(name, {timeout:60000}, async (t) => {
  let pw;
  try { pw = await loadPlaywright(); } catch (e) {
    if (e.code === 'NO_PLAYWRIGHT') return t.skip('Playwright not installed');
    throw e;
  }
  await fn(t, pw);
});

browserTest('a private proof compares the same state, flags occlusion and offscreen results and never records a pick', async (t, pw) => {
  const root = fixture(t);
  const report = await proof(root);
  assert.ok(report.interactive);
  assert.equal(report.runs.length, 4);
  for (const run of report.runs) {
    assert.equal(run.status, 'matched');
    assert.deepEqual(run.frames.map(f => f.position), [0,3]);
    for (const f of run.frames) {
      assert.ok(f.cues.includes('Check overlap · Other'));
      assert.equal(f.cues.includes('Outside view · #stock'),run.width === 390);
      assert.equal(readFileSync(join(dirname(report.file),f.file)).readUInt32BE(16),run.width);
    }
  }
  assert.ok(!existsSync(join(root,'chosen')));
  assert.ok(!existsSync(join(root,'behavior.lock.json')));
  assert.ok(!read(report.file).includes(root));
  const browser = await launchChromium(pw);
  t.after(() => browser.close());
  const page = await browser.newPage({offline:true});
  page.setDefaultTimeout(3000);
  const requests = [];
  page.on('request', req => { if (/^https?:/.test(req.url())) requests.push(req.url()); });
  await page.goto(pathToFileURL(report.file).href);
  assert.equal(await page.evaluate(() => window.injected), undefined);
  assert.equal(await page.locator('figure').count(), 2);
  await page.getByRole('button', {name:'390 px'}).click();
  await page.getByRole('button', {name:'Step 3'}).click();
  assert.match(await page.locator('img').first().getAttribute('src'), /390-0-3/);
  await page.locator('img').first().evaluate(img => img.decode());
  assert.equal(await page.locator('img').first().evaluate(img => img.naturalWidth), 390);
  const image = join(dirname(report.file), report.runs[0].frames[0].file);
  await page.locator('#file').setInputFiles(image);
  await page.locator('img').last().evaluate(img => img.decode());
  assert.equal(await page.locator('figure').count(), 3);
  await page.getByRole('button',{name:'Remove image'}).click();
  assert.equal(await page.locator('figure').count(), 2);
  await page.locator('summary').click();
  await page.locator('#issues button').first().click();
  assert.match(await page.locator('#now').innerText(),/Opening/);
  await page.setViewportSize({width:320,height:760});
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  assert.deepEqual(requests, []);
});

browserTest('a broken direction stays in the report, and a static preview carries no interaction claim', async (t) => {
  const root = fixture(t);
  const file = join(root,'concepts/a/index.html');
  writeFileSync(file, read(file).replace('Sold out','Unavailable'));
  const first = await proof(root);
  assert.deepEqual(first.runs.map(r=>r.status),['different','different','matched','matched']);
  assert.equal(first.runs[0].step,3);
  assert.equal(first.runs[0].frames.at(-1).position,3);
  rmSync(join(root,'behavior.json'));
  writeFileSync(file, '<img src="https://example.invalid/blocked">');
  const second = await proof(root);
  assert.notEqual(second.file, first.file);
  assert.equal(second.interactive,false);
  assert.equal(second.runs[0].status,'unverified');
  assert.match(second.runs[0].reason,/network/);
  assert.ok(second.runs.every(r=>r.frames.length === 1));
  assert.ok(existsSync(first.file));
});
