#!/usr/bin/env node
// Makes docs/images/landing-story.png: the landing page's six steps at phone width, one frame per step, side by side.
// Usage: node scripts/make-landing-story.mjs [landing URL]   (overwrites the file)
//   The URL defaults to the published landing page. To picture a change before it ships, run the landing locally
//   and pass its address, for example http://localhost:5173/showpiece.
//   exit 0 done, 3 Playwright or Chromium is missing, 4 the page could not open or has no #story section
// Lives outside the skill folder and is not installed with it.
import { mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { explain, launchChromium, loadPlaywright } from '../skills/showpiece/scripts/lib/browser.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'docs', 'images', 'landing-story.png');
const URL = process.argv[2] ?? 'https://seungho-apps.vercel.app/showpiece';
const PHONE = { width: 390, height: 844 };
const STEPS = 6; // the story has 7 parts: part 0 is the prompt, parts 1 to 6 are the steps pictured
const AT = 0.95; // how far into each step to stop, as the timeline's arrow keys do
const SETTLE_MS = 1600; // lets each step's stickers finish arriving before the frame is taken
const FRAME_W = 262; // the sheet: six frames at this width, PAD around them and GAP between, on the page's cream
const PAD = 22;
const GAP = 14;
const MAX_BYTES = 600 * 1024;

async function fontsReady(page) {
  await page.evaluate(() => document.fonts.ready);
}

// Scrolls the landing to each step and keeps a phone-sized screenshot of it.
async function shootSteps(browser, tmp) {
  const page = await browser.newPage({ viewport: PHONE, deviceScaleFactor: 2 });
  try {
    const res = await page.goto(URL, { waitUntil: 'networkidle' });
    if (!res || !res.ok()) throw Object.assign(new Error(`Could not open ${URL}`), { code: 'NO_PAGE' });
    await fontsReady(page);
    const story = await page.evaluate(() => {
      const s = document.querySelector('#story');
      return s ? { top: s.getBoundingClientRect().top + window.scrollY, height: s.offsetHeight } : null;
    });
    if (!story) throw Object.assign(new Error(`${URL} has no #story section`), { code: 'NO_PAGE' });
    const span = story.height - PHONE.height;
    const files = [];
    for (let step = 1; step <= STEPS; step += 1) {
      await page.evaluate((y) => window.scrollTo(0, y), Math.round(story.top + (span * (step + AT)) / (STEPS + 1)));
      await page.waitForTimeout(SETTLE_MS);
      const file = path.join(tmp, `step-${step}.png`);
      await page.screenshot({ path: file });
      files.push(file);
    }
    return files;
  } finally {
    await page.close();
  }
}

function sheetHtml(files) {
  const h = Math.round((FRAME_W * PHONE.height) / PHONE.width);
  const frames = files.map((f) => `<div class="frame" style="height:${h}px"><img src="${pathToFileURL(f).href}" alt=""></div>`).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; }
  body { margin: 0; background: #f6f3ec; }
  main { display: flex; gap: ${GAP}px; width: max-content; padding: ${PAD}px; }
  .frame { width: ${FRAME_W}px; overflow: hidden; border-radius: 10px; box-shadow: 0 6px 14px -6px rgb(60 50 30 / 0.3); }
  img { display: block; width: 100%; }
</style></head><body><main>${frames}</main></body></html>`;
}

async function main() {
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'showpiece-story-'));
  let browser;
  try {
    browser = await launchChromium(await loadPlaywright());
    const files = await shootSteps(browser, tmp);
    const sheet = path.join(tmp, 'sheet.html');
    writeFileSync(sheet, sheetHtml(files));
    const page = await browser.newPage({ viewport: { width: 1800, height: 700 } });
    await page.goto(pathToFileURL(sheet).href);
    await page.evaluate(() => Promise.all([...document.images].map((img) => img.decode())));
    await page.locator('main').screenshot({ path: OUT });
    await page.close();
    const bytes = statSync(OUT).size;
    if (bytes > MAX_BYTES) throw new Error(`${path.relative(ROOT, OUT)} is over ${MAX_BYTES / 1024} KB`);
    process.stdout.write(`${path.relative(ROOT, OUT)} (${Math.round(bytes / 1024)} KB, from ${URL})\n`);
    return 0;
  } catch (e) {
    if (e.code === 'NO_PLAYWRIGHT' || e.code === 'NO_BROWSER') {
      process.stderr.write(`${explain(e)}\n`);
      return 3;
    }
    if (e.code === 'NO_PAGE') {
      process.stderr.write(`${e.message}\n`);
      return 4;
    }
    throw e;
  } finally {
    if (browser) await browser.close();
    rmSync(tmp, { recursive: true, force: true });
  }
}

process.exitCode = await main();
