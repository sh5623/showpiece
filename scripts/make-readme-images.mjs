#!/usr/bin/env node
// Makes the README pictures from the demo job in examples/demo-job:
//   docs/images/concept-board.png    the three live columns with their trade-offs
//   docs/images/review-captures.png  one concept captured at 1440, 768 and 390 px, side by side
// Usage: node scripts/make-readme-images.mjs   (from any folder; overwrites both files)
//   exit 0 done, 1 the demo job fails the concepts check, 3 Playwright or Chromium is missing
// Lives outside the skill folder and is not installed with it. docs/images/flow.svg is drawn by hand, and
// docs/images/landing-story.png comes from scripts/make-landing-story.mjs.
import { mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildBoard, checkConcepts } from '../skills/showpiece/scripts/concepts-check.mjs';
import { capture } from '../skills/showpiece/scripts/capture.mjs';
import { explain, launchChromium, loadPlaywright } from '../skills/showpiece/scripts/lib/browser.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const JOB = path.join(ROOT, 'examples', 'demo-job');
const OUT = path.join(ROOT, 'docs', 'images');
const BOARD_PNG = path.join(OUT, 'concept-board.png');
const CAPTURES_PNG = path.join(OUT, 'review-captures.png');
const CAPTURED = 'a'; // the concept shown at three widths
const WIDTHS = [1440, 768, 390];
const VIEW_H = 900; // capture.mjs takes every width with a 900 px tall window
const MAX_BYTES = 600 * 1024;
const SETTLE_MS = 3500; // lets each concept finish its arrival moment before the board is taken

// Waits until web fonts are in use in the page and in every frame it holds.
async function fontsReady(page) {
  for (const frame of page.frames()) await frame.evaluate(() => document.fonts.ready);
}

// Opens a page and keeps every request that failed, so no picture is taken with fallback fonts.
async function open(browser, url, options) {
  const page = await browser.newPage(options);
  const failed = [];
  page.on('requestfailed', (r) => failed.push(r.url()));
  page.on('response', (r) => {
    if (r.status() >= 400) failed.push(r.url());
  });
  await page.goto(url, { waitUntil: 'networkidle' });
  return { page, failed };
}

function stopOnFailed(failed) {
  if (failed.length === 0) return;
  const more = failed.length > 1 ? ` and ${failed.length - 1} more` : '';
  throw new Error(`Could not load ${failed[0]}${more}. Check the network and run again.`);
}

// Takes a screenshot with each setting in turn until the file fits under MAX_BYTES.
async function shootUnderLimit(file, settings, shoot) {
  for (const s of settings) {
    await shoot(s);
    const bytes = statSync(file).size;
    if (bytes <= MAX_BYTES) return { ...s, bytes };
  }
  throw new Error(`${path.relative(ROOT, file)} stays over ${MAX_BYTES / 1024} KB at every setting`);
}

async function boardImage(browser, boardFile) {
  // The board is taken 1440 wide; a narrower window is the fallback when the file is too big.
  return shootUnderLimit(BOARD_PNG, [{ width: 1440 }, { width: 1280 }, { width: 1120 }], async ({ width }) => {
    const { page, failed } = await open(browser, pathToFileURL(boardFile).href, { viewport: { width, height: VIEW_H } });
    try {
      await fontsReady(page);
      await page.waitForTimeout(SETTLE_MS);
      await fontsReady(page);
      stopOnFailed(failed);
      // Keep the README preview focused on the three choices.
      const columns = await page.locator('.cols').boundingBox();
      await page.screenshot({ path: BOARD_PNG, clip: { x: 0, y: 0, width, height: Math.ceil(columns.y + columns.height) + 12 } });
    } finally {
      await page.close();
    }
  });
}

// A small local page that sets the three first views side by side at one scale, with their widths under them.
function sheetHtml(shots) {
  const gap = 32;
  const pad = 48;
  const scale = (1440 - 2 * pad - gap * (shots.length - 1)) / shots.reduce((n, s) => n + s.width, 0);
  const figures = shots
    .map((s) => {
      const w = Math.round(s.width * scale);
      const h = Math.round(VIEW_H * scale);
      return `<figure style="width:${w}px"><div class="frame" style="height:${h}px"><img src="${s.file}" alt=""></div><figcaption>${s.width} px</figcaption></figure>`;
    })
    .join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; }
  body { margin: 0; background: #f6f8fa; font: 500 15px/1.3 system-ui, -apple-system, "Segoe UI", sans-serif; color: #57606a; }
  main { display: flex; align-items: flex-start; gap: ${gap}px; width: 1440px; padding: ${pad}px ${pad}px 36px; }
  figure { margin: 0; }
  .frame { overflow: hidden; border: 1px solid #d0d7de; border-radius: 6px; background: #ffffff; }
  img { display: block; width: 100%; }
  figcaption { margin-top: 12px; text-align: center; }
</style></head><body><main>${figures}</main></body></html>`;
}

async function capturesImage(browser, tmp) {
  const url = pathToFileURL(path.join(JOB, 'concepts', CAPTURED, 'index.html')).href;
  const manifest = await capture({ url, out: tmp, widths: WIDTHS, steps: 1 });
  const shots = WIDTHS.map((width) => {
    const full = manifest.shots.find((s) => s.width === width && s.kind === 'full' && !s.reducedMotion);
    if (!full) throw new Error(`capture made no full-page shot at ${width} px`);
    return { width, file: full.file };
  });
  const sheet = path.join(tmp, 'sheet.html');
  writeFileSync(sheet, sheetHtml(shots));
  // Sharper on high-density screens when it fits; plainer pixels when it does not.
  return shootUnderLimit(CAPTURES_PNG, [{ scale: 2 }, { scale: 1.5 }, { scale: 1 }], async ({ scale }) => {
    const { page, failed } = await open(browser, pathToFileURL(sheet).href, { viewport: { width: 1440, height: 600 }, deviceScaleFactor: scale });
    try {
      await page.evaluate(() => Promise.all([...document.images].map((img) => img.decode())));
      await fontsReady(page);
      stopOnFailed(failed);
      await page.locator('main').screenshot({ path: CAPTURES_PNG });
    } finally {
      await page.close();
    }
  });
}

async function main() {
  const check = checkConcepts(JOB, { ready: true });
  if (!check.ok) {
    process.stdout.write(check.problems.map((p) => `${p}\n`).join(''));
    return 1;
  }
  const boardFile = buildBoard(JOB, { ready: true });
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'showpiece-readme-'));
  let browser;
  try {
    browser = await launchChromium(await loadPlaywright());
    const board = await boardImage(browser, boardFile);
    const sheet = await capturesImage(browser, tmp);
    const kb = (n) => `${Math.round(n / 1024)} KB`;
    process.stdout.write(`${path.relative(ROOT, BOARD_PNG)} (${board.width} px wide, ${kb(board.bytes)})\n`);
    process.stdout.write(`${path.relative(ROOT, CAPTURES_PNG)} (scale ${sheet.scale}, ${kb(sheet.bytes)})\n`);
    return 0;
  } catch (e) {
    if (e.code === 'NO_PLAYWRIGHT' || e.code === 'NO_BROWSER') {
      process.stderr.write(`${explain(e)}\n`);
      return 3;
    }
    throw e;
  } finally {
    if (browser) await browser.close();
    rmSync(tmp, { recursive: true, force: true });
  }
}

process.exitCode = await main();
