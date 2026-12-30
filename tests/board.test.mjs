import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checkConcepts, buildBoard } from '../skills/showpiece/scripts/concepts-check.mjs';
import { launchChromium, loadPlaywright } from '../skills/showpiece/scripts/lib/browser.mjs';

const demo = fileURLToPath(new URL('../examples/demo-job/', import.meta.url));
const read = (file) => readFileSync(file, 'utf8');

function portableCopy(t) {
  const root = mkdtempSync(join(tmpdir(), 'showpiece-board-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const job = join(root, 'demo-job');
  cpSync(demo, job, { recursive: true });
  const opts = { ready: true };
  assert.deepEqual(checkConcepts(job, opts).problems, []);
  const html = read(buildBoard(job, opts));
  assert.equal(html, read(join(demo, 'concepts/index.html')), 'regenerate the demo with concepts-check.mjs examples/demo-job --ready');
  rmSync(job, { recursive: true });
  const board = join(root, '보드 copy.html');
  writeFileSync(board, html);
  return pathToFileURL(board).href;
}

test('the downloadable board matches the template and the demo inputs', (t) => {
  portableCopy(t);
});

test('the HTML file alone supports previews, mixing and a manual clipboard fallback', { timeout: 45000 }, async (t) => {
  let playwright;
  try { playwright = await loadPlaywright(); } catch (e) {
    if (e.code === 'NO_PLAYWRIGHT') return t.skip('playwright not installed');
    throw e;
  }
  const browser = await launchChromium(playwright);
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  await page.route(/^https?:/, (route) => route.abort());
  // Avoid writing to the operator's real clipboard.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text) => {
      if (window.denyCopy) throw new Error('denied');
      window.copied = text;
    } } });
  });
  await page.goto(portableCopy(t));
  const frames = page.locator('.concept iframe');
  assert.equal(await frames.count(), 3);
  assert.deepEqual(await frames.evaluateAll((els) => els.map((e) => e.sandbox.value)), Array(3).fill('allow-scripts allow-forms'));
  for (const iframe of await frames.all()) {
    const frame = iframe.contentFrame();
    const email = frame.locator('#email');
    await email.fill('invalid');
    await frame.locator('#join button').click();
    assert.equal(await email.getAttribute('aria-invalid'), 'true');
    await email.fill('sample@example.com');
    await frame.locator('#join button').click();
    assert.match(await frame.locator('#join .done').innerText(), /sample@example.com/);
  }
  const first = frames.nth(0).contentFrame();
  // A simulated submit works, but an unhandled native form must not post to an external service.
  const blocked = await first.locator('body').evaluate((body) => new Promise((resolve) => {
    document.addEventListener('securitypolicyviolation', (e) => resolve(e.effectiveDirective), { once: true });
    const form = document.createElement('form');
    form.action = 'https://example.invalid/submit';
    body.append(form);
    form.submit();
    form.remove();
  }));
  assert.equal(blocked, 'form-action');
  const stall = first.getByRole('radio', { name: 'Stall' });
  await stall.click();
  assert.equal(await stall.getAttribute('aria-checked'), 'true');
  await first.locator('a[href="#how"]').click();
  assert.ok(await first.locator('body').evaluate(() => location.hash === '#how' && scrollY > 0));
  await page.getByRole('button', { name: /Mobile/ }).click();
  assert.equal(await frames.first().evaluate((frame) => frame.offsetWidth), 390);
  await page.getByRole('button', { name: /Enlarge b/i }).click();
  const zoom = page.locator('.zoom iframe').contentFrame();
  const signature = zoom.locator('.num').first();
  const lettering = await signature.evaluate((el) => getComputedStyle(el).fontFamily);
  await zoom.locator('#heat').press('End');
  assert.match(await zoom.locator('#reading').innerText(), /1,260/);
  // A focused sandboxed document handles its own keystrokes.
  await page.locator('.zpick').click();
  await page.locator('.zoom').waitFor({ state: 'hidden' });
  assert.match(await page.locator('#message').inputValue(), /Cone pack/);
  await page.keyboard.press('Escape');
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    for (const label of ['Show details', 'Hide details']) {
      await page.getByRole('button', { name: label }).click();
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), String(width));
    }
  }
  await page.locator('.pick').nth(1).click();
  const reply = page.locator('#message');
  assert.ok(await reply.evaluate(() => getComputedStyle(document.documentElement).overflowY === 'hidden'));
  for (const [width, height] of [[1366, 650], [390, 640]]) {
    await page.setViewportSize({ width, height });
    assert.ok(await page.locator('.copy').evaluate((el) => el.getBoundingClientRect().bottom <= innerHeight));
  }
  assert.match(await reply.inputValue(), /Cone pack/);
  await page.getByLabel('Typography from').selectOption('0');
  await page.getByLabel('Colors from').selectOption('2');
  await page.locator('.result[data-tone="ok"]').waitFor();
  const mixed = frames.nth(1).contentFrame();
  assert.match(await mixed.locator('#reading').innerText(), /1,260/);
  assert.equal(await mixed.locator('.num').first().evaluate((el) => getComputedStyle(el).fontFamily), lettering);
  assert.match(await mixed.locator('body').evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--sp-heading')), /Martian Mono/);
  assert.match(await page.locator('#type-note').textContent(), /Martian Mono/);
  assert.equal(await page.locator('.palette-note .strip').innerHTML(), await page.locator('article .strip').last().innerHTML());
  await page.locator('#notes').fill('신청 버튼은 첫 화면에 남겨줘.');
  const text = await reply.inputValue();
  for (const phrase of ['Cone pack', 'Chart recorder', 'Long night', 'confirmation', 'original font in the signature move', '신청 버튼']) {
    assert.ok(text.includes(phrase), phrase);
  }
  assert.equal(await page.evaluate(() => window.copied), undefined);
  const copy = page.getByRole('button', { name: 'Copy reply' });
  await copy.click();
  assert.equal(await page.evaluate(() => window.copied), text);
  await page.evaluate(() => { window.denyCopy = true; });
  await copy.click();
  assert.equal(await reply.evaluate((el) => el.value.slice(el.selectionStart, el.selectionEnd)), text);
  await page.keyboard.press('Escape');
  await page.locator('.pick').first().click();
  assert.doesNotMatch(await reply.inputValue(), /Cone pack|신청 버튼/);
  await page.keyboard.press('Escape');
  await page.locator('.pick').nth(1).click();
  assert.equal(await reply.inputValue(), text);
  assert.deepEqual(errors, []);
});
