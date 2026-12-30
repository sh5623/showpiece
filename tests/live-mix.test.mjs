import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { boardInputs, buildBoard, checkConcepts } from '../skills/showpiece/scripts/concepts-check.mjs';
import { launchChromium, loadPlaywright } from '../skills/showpiece/scripts/lib/browser.mjs';
import { readTheme } from '../skills/showpiece/scripts/lib/mix.mjs';
import { materialize } from '../skills/showpiece/scripts/mix.mjs';

const source = fileURLToPath(new URL('../examples/sling/', import.meta.url));
const read = (f) => readFileSync(f, 'utf8');
const sample = (t) => {
  const root = mkdtempSync(join(tmpdir(), 'live mix '));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  cpSync(source, root, { recursive: true });
  return root;
};
const browserTest = (name, fn) => test(name, { timeout: 60000 }, async (t) => {
  let pw;
  try { pw = await loadPlaywright(); } catch (e) {
    if (e.code === 'NO_PLAYWRIGHT') return t.skip('playwright not installed');
    throw e;
  }
  const browser = await launchChromium(pw);
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: {width: 1440, height: 900}, reducedMotion: 'reduce', offline: true });
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(/^https?:/, (r) => { errors.push(r.request().url()); return r.abort(); });
  await fn(t, page);
  assert.deepEqual(errors, []);
});
const refresh = (root) => buildBoard(root, {ready: true});
const ready = (page) => page.locator('.result[data-tone="ok"]').waitFor();
const input = async (page, field, n) => {
  await page.locator('#' + field).selectOption(String(n));
  await ready(page);
};

test('live presets are opt-in, validated and revision-bound', (t) => {
  const root = sample(t);
  const board = join(root, 'concepts/index.html');
  assert.deepEqual(checkConcepts(root, {ready:true}).problems, []);
  const stored = read(board);
  assert.ok(read(refresh(root)) === stored, 'regenerate the offline board');
  const file = join(root, 'concepts/a/index.html');
  const raw = read(file);
  const choice = JSON.parse(read(join(root, 'selection.json')));
  assert.equal(choice.revision, boardInputs(root).revision);
  writeFileSync(file, raw.replace(/\n/g, '\r\n'));
  assert.equal(choice.revision, boardInputs(root).revision);
  assert.equal(readTheme('<style>:root { --ink:black }</style>'), null);
  for (const value of ['url(https://example.invalid)', 'red; color:black', 'var(--other)', '#333!important']) {
    const bad = raw.replace(/--sp-bg: [^;]+;/, '--sp-bg: ' + value + ';');
    assert.throws(() => readTheme(bad));
    writeFileSync(file, bad);
    assert.equal(checkConcepts(root, {ready:true}).ok, false);
  }
  writeFileSync(file, raw + '\n');
  assert.throws(() => materialize(root, choice), /Board changed/);
  writeFileSync(file, raw);
  assert.throws(() => materialize(root, {...choice, base:'../a'}), /No live theme/);
  writeFileSync(join(root, 'direction.json'), '{"fixedAxes":["colorAnchor"]}');
  assert.throws(() => materialize(root, choice), /Board changed/);
  const {revision} = boardInputs(root);
  assert.throws(() => materialize(root, {...choice, revision, fixedAxes:['colorAnchor']}), /locked/);
});

browserTest('sold out stays sold out through enlargement, live changes, compare, undo and export', async (t, page) => {
  const root = sample(t);
  await page.goto(pathToFileURL(refresh(root)).href);
  const b = page.locator('.concept').last();
  const frame = b.frameLocator('iframe');
  const state = () => frame.locator('body').evaluate((body) => {
    const get = (s) => document.querySelector(s);
    return {
      font: getComputedStyle(get('h1')).fontFamily, bg: getComputedStyle(body).backgroundColor,
      price: get('[data-price]').textContent, disabled: get('[data-action="add"]').disabled,
      stock: get('#stock').textContent, original: !!window.kept,
    };
  });
  const expectSold = async () => {
    const {price,disabled,stock,original} = await state();
    assert.deepEqual({price,disabled,stock,original}, {price:'$86',disabled:true,stock:'Sold out',original:true});
  };
  await frame.locator('[data-size="5"]').click();
  await frame.locator('[data-color="lake"]').click();
  await frame.locator('body').evaluate(() => { window.kept = true; });
  const before = await state();
  await b.locator('.expand').click();
  await page.locator('.zpick').click();
  await ready(page);
  await expectSold();
  await input(page, 'type', 0);
  const typed = await state();
  assert.notEqual(typed.font, before.font);
  assert.equal(typed.bg, before.bg);
  await input(page, 'palette', 0);
  const mixed = await state();
  assert.notEqual(mixed.bg, before.bg);
  assert.equal(mixed.font, typed.font);
  await expectSold();
  await page.locator('.original').click();
  await ready(page);
  assert.deepEqual(await state(), before);
  assert.ok(await page.locator('.save').isDisabled());
  await page.locator('.original').click();
  await ready(page);
  assert.deepEqual(await state(), mixed);
  await page.locator('button[data-size=mobile]').click();
  await ready(page);
  await expectSold();
  await page.locator('.focus-view').click();
  await expectSold();
  await page.locator('.original').click();
  await frame.locator('body').evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  assert.deepEqual(await state(), before);
  await page.locator('.focus-view').click();
  await ready(page);
  await input(page, 'palette', 1);
  assert.deepEqual(await state(), typed);
  await input(page, 'palette', 0);
  const recipe = JSON.parse((await page.locator('#message').inputValue()).split('\nShowpiece ').at(-1));
  assert.deepEqual(recipe, JSON.parse(read(join(root,'selection.json'))));
  assert.match(await page.locator('#message').inputValue(), /Sold-out combination/);
  const approved = materialize(root, recipe);
  assert.throws(() => materialize(root, recipe), /EEXIST/);
  const pending = page.waitForEvent('download');
  await page.locator('.save').click();
  const saved = read(await (await pending).path());
  assert.doesNotMatch(saved, /sp-frame-start|sp-change|about:srcdoc/);
  assert.ok(saved === read(approved), 'download and agent materialization must agree');
  await page.locator('.reset').click();
  await ready(page);
  assert.deepEqual(await state(), before);
  await frame.locator('[data-color="clay"]').click();
  assert.equal((await state()).disabled, false);
  await page.locator('.cancel').click();
  assert.equal((await state()).stock, 'In stock');
});

browserTest('a preview accepts preset indices from its parent only and respects locked axes', async (t, page) => {
  const root = sample(t);
  writeFileSync(join(root, 'direction.json'), '{"fixedAxes":["colorAnchor","typeVoice"]}');
  await page.goto(pathToFileURL(refresh(root)).href);
  await page.locator('.pick').last().click();
  await ready(page);
  assert.ok(await page.locator('#type').isDisabled());
  assert.ok(await page.locator('#palette').isDisabled());
  const frame = page.locator('.studio').frameLocator('iframe');
  const theme = () => frame.locator('body').evaluate(() => document.documentElement.style.cssText);
  const before = await theme();
  assert.match(before, /Georgia/);
  await frame.locator('body').evaluate(() => window.postMessage({kind:'sp-change', seq:1, type:0, palette:0}, '*'));
  await page.locator('.studio iframe').evaluate((el) => {
    el.contentWindow.postMessage({kind:'sp-change',seq:2,type:0,palette:'url(https://example.invalid/)'}, '*');
  });
  await frame.locator('body').evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  assert.equal(await theme(), before);
  assert.equal(await page.locator('.original').isDisabled(), true);
});

browserTest('legacy cards remain request-only and cannot pretend to apply a style', async (t,page) => {
  const root = sample(t);
  const file=join(root, 'concepts/a/index.html');
  writeFileSync(file,read(file).replace('showpiece-theme','old-theme'));
  await page.goto(pathToFileURL(refresh(root)).href);
  await page.locator('.pick').last().click();
  await ready(page);
  await page.locator('#type').selectOption('0');
  assert.match(await page.locator('.result').innerText(), /Request only/);
  assert.ok(await page.locator('.save').isDisabled());
  assert.doesNotMatch(await page.locator('#message').inputValue(), /"revision"/);
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.studio').count(), 0);
});

browserTest('all offline mixes use the same frame at both widths, including a 320px host', async (t,page) => {
  await page.goto(pathToFileURL(refresh(sample(t))).href);
  for (const card of await page.locator('.concept').all()) {
    await card.locator('.pick').click();
    for (const [width, mode] of [[1440,'desktop'],[320,'mobile']]) {
      await page.setViewportSize({width,height:760});
      await page.locator('button[data-size='+mode+']').click();
      for (const type of [0,1]) for (const palette of [0,1]) {
        await input(page,'type',type);
        await input(page,'palette',palette);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        assert.ok(await card.frameLocator('iframe').locator('body').evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      }
    }
    await page.locator('.cancel').click();
  }
});
