import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { runBehavior } from '../skills/showpiece/scripts/behavior.mjs';
import { baselineIssue, validatePlan } from '../skills/showpiece/scripts/lib/behavior-plan.mjs';
import { loadPlaywright } from '../skills/showpiece/scripts/lib/browser.mjs';
import { materialize } from '../skills/showpiece/scripts/mix.mjs';
import { checkGate } from '../skills/showpiece/scripts/gate.mjs';

const example = fileURLToPath(new URL('../examples/sling/', import.meta.url));
const cli = fileURLToPath(new URL('../skills/showpiece/scripts/behavior.mjs', import.meta.url));
const read = (f) => readFileSync(f, 'utf8');
const run = (args, env = process.env) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', env });
const plan = (steps) => ({ version: 1, scenarios: [{ name: 'Action', steps }] });
const click = { click: { role: 'button', name: 'Next' } };
const expect = { expect: '#state', text: 'Complete' };

function sample(t) {
  const root = mkdtempSync(join(tmpdir(), 'mix 검증 '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  cpSync(example, root, { recursive: true });
  const html = materialize(root, JSON.parse(read(join(root, 'selection.json'))));
  return { root, html, lock: join(root, 'behavior.lock.json'), app: join(root, 'implementation.html') };
}

test('a plan must perform an action and check an explicit result, with no scripts or arbitrary targets', () => {
  assert.deepEqual(validatePlan(plan([click, expect])), plan([click, expect]));
  for (const bad of [[], [click], [expect], [expect, click], [click, { ...expect, tyop: true }],
    [click, { expect: '#no', visible: false }], [click, { expect: '#x', disabled: 'false' }],
    [click, { expect: click.click, hidden: true }], [click, { expect: '#x', hidden: false }],
    [{ click: 'body >> nth=0' }, expect], [{ fill: '#pin', value: 'x', code: 'no' }, expect],
    [{ evaluate: 'invalid' }, expect], [{ press: '#el', key: 'Control+V' }, expect]]) {
    assert.throws(() => validatePlan(plan(bad)));
  }
  assert.throws(() => validatePlan({ version: 1, scenarios: [] }));
});

test('CLI reports missing browser and invalid inputs separately and never creates a green record', (t) => {
  const { root, lock } = sample(t);
  assert.equal(run([]).status, 2);
  assert.equal(run(['record', root], { ...process.env, SHOWPIECE_FORCE_NO_PLAYWRIGHT: '1' }).status, 3);
  assert.equal(run(['verify', root, '--url', 'http://127.0.0.1/']).status, 4);
  assert.ok(!existsSync(lock));
  assert.ok(checkGate('build', root).missing.some((s) => s.startsWith('behavior.lock.json')));
  assert.ok(!checkGate('concepts', root).missing.some((s) => s.startsWith('behavior.lock.json')));
});

const browserTest = (name, fn) => test(name, { timeout: 60000 }, async (t) => {
  try { await loadPlaywright(); } catch (err) {
    if (err.code === 'NO_PLAYWRIGHT') return t.skip('playwright not installed');
    throw err;
  }
  await fn(t);
});

browserTest('review replays a locked selection against a different implementation and catches a sold-out regression', async (t) => {
  const { root, html, lock, app } = sample(t);
  const before = await runBehavior('record', root);
  assert.equal(before.status, 'recorded');
  assert.equal(baselineIssue(root), null);
  assert.deepEqual(before.results.map((r) => r.width), [1440, 1440, 390, 390]);
  const saved = read(lock);
  await assert.rejects(runBehavior('record', root), /preserved/);
  await assert.rejects(runBehavior('verify', root, pathToFileURL(html).href), /implementation/);
  await assert.rejects(runBehavior('verify', root, 'https://example.org/'), /loopback/);
  await assert.rejects(runBehavior('verify', root, 'http://localhost:3000/?session=x'), /query/);
  const appURL = pathToFileURL(app).href;
  writeFileSync(lock, saved.replace('recorded', 'preserved'));
  assert.ok(baselineIssue(root));
  writeFileSync(lock, saved);
  const copy = join(root, 'copy.html');
  for (const file of [html, join(root, 'concepts/b/index.html')]) {
    cpSync(file, copy);
    await assert.rejects(runBehavior('verify', root, pathToFileURL(copy).href), /reference copy/);
  }
  const good = await runBehavior('verify', root, appURL);
  assert.equal(good.status, 'preserved');
  assert.equal(good.revision, before.revision);
  assert.notEqual(good.entryHash, before.entryHash);
  assert.equal(JSON.parse(read(good.report)).status, 'preserved');
  assert.match(read(good.summary), /\$86/);
  assert.match(read(good.summary), /Typography, color and layout require visual review/);
  const src = read(app);
  writeFileSync(app, src.replace('unavailable || !!state.added', '!!state.added'));
  const bad = run(['verify', root, '--url', appURL]);
  assert.equal(bad.status, 1, bad.stderr);
  const result = JSON.parse(bad.stdout);
  assert.equal(result.status, 'different');
  assert.match(read(result.summary), /Behavior changed/);
  assert.match(read(result.summary), /Step 7/);
  const delta = result.results.filter((r) => r.status === 'different');
  assert.deepEqual(delta.map(({ width, expected, actual }) => [width, expected, actual]), [[1440, true, false], [390, true, false]]);
  assert.ok(delta.every((r) => r.check === 'disabled' && r.step === 7));
  assert.equal(read(lock), saved);
  writeFileSync(app, src.replace('<output data-price>', '<output data-price>$64</output><output data-price>'));
  assert.equal((await runBehavior('verify', root, appURL)).status, 'unverified');
  writeFileSync(html, read(html) + ' ');
  assert.ok(baselineIssue(root));
  await assert.rejects(runBehavior('verify', root, appURL), /changed/);
});

browserTest('ARIA alone cannot disable a purchase and Undo must hide the receipt', async (t) => {
  const { root, app } = sample(t);
  const url = pathToFileURL(app).href;
  const original = read(app);
  assert.equal((await runBehavior('record', root)).status, 'recorded');
  for (const [broken, check, step] of [
    [original.replace('.disabled = unavailable || !!state.added;', ".setAttribute('aria-disabled', String(unavailable || !!state.added));"), 'disabled', 7],
    [original.replace('= !state.added;', '= !state.added && !window.wasAdded; window.wasAdded ||= !!state.added;'), 'hidden', 16],
  ]) {
    writeFileSync(app, broken);
    const result = await runBehavior('verify', root, url);
    assert.equal(result.status, 'different');
    assert.deepEqual(result.results.filter((r) => r.status === 'different').map((r) => [r.width, r.check, r.step]),
      [[1440, check, step], [390, check, step]]);
  }
});

browserTest('a failed baseline cannot authorize review, and modifying the plan invalidates the pick', async (t) => {
  const { root, html, lock } = sample(t);
  const file = join(root, 'behavior.json');
  const original = read(file);
  writeFileSync(file, original.replace('$86', '$88'));
  await assert.rejects(runBehavior('record', root), /changed since selection/);
  rmSync(join(root, 'chosen', 'mix.json'));
  writeFileSync(file, JSON.stringify(plan([{ click: '#apply' }, expect])));
  writeFileSync(html, '<button id="apply" onclick="throw Error()">Go</button><div id="state">Complete</div>');
  const bad = await runBehavior('record', root);
  assert.equal(bad.status, 'unverified');
  assert.ok(!existsSync(lock));
});

browserTest('a loopback build supports real inputs, async UI and keyboard replay and fails closed on external requests', async (t) => {
  const { root, html, lock } = sample(t);
  rmSync(join(root, 'chosen', 'mix.json'));
  const file = join(root, 'behavior.json');
  writeFileSync(file, JSON.stringify(plan([
    { fill: '#entry', value: 'Sample' }, { expect: '#entry', value: 'Sample' },
    { select: '#size', value: '2' }, { expect: '#size', value: '2' },
    { press: '#tick', key: 'Space' }, { expect: '#tick', checked: true },
    click, expect, { expect: '#state', attribute: { name: 'data-ready', value: 'yes' } },
  ])));
  let page = '<input id="entry"><input type="checkbox" id="tick"><select id="size"><option>1</option><option>2</option></select>' +
    '<button onclick="setTimeout(()=>{state.textContent=\'Complete\';state.dataset.ready=\'yes\'},120)">Next</button><p id="state">Waiting</p>';
  writeFileSync(html, page);
  assert.equal((await runBehavior('record', root)).status, 'recorded');
  let redirect = false;
  const server = createServer((_req, res) => {
    if (redirect) return res.writeHead(302, { Location: 'https://example.invalid/' }).end();
    res.setHeader('Content-Type', 'text/html');
    res.end(page);
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  t.after(() => server.close());
  const url = 'http://127.0.0.1:' + server.address().port + '/local';
  assert.match((await runBehavior('verify', root, url)).results[0].reason, /copy/);
  page = '<title>Independent fixture</title>' + page;
  assert.equal((await runBehavior('verify', root, url)).status, 'preserved');
  page += '<img src="https://example.invalid/not-loaded">';
  const blocked = await runBehavior('verify', root, url);
  assert.equal(blocked.status, 'unverified');
  assert.match(blocked.results[0].reason, /network/);
  redirect = true;
  assert.match((await runBehavior('verify', root, url)).results[0].reason, /network/);
  writeFileSync(file, read(file).replace('Sample', 'Different'));
  assert.ok(baselineIssue(root));
  writeFileSync(lock, '{}');
  assert.ok(baselineIssue(root));
});
