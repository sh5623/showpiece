#!/usr/bin/env node
// Multi-width screenshots: full page, scroll steps, optional dense range, optional reduced-motion set.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadPlaywright, launchChromium, explain } from './lib/browser.mjs';

const VIEW_H = 900;
const SETTLE_MS = 300;
const DENSE_GAP = 100;
const DENSE_MAX = 30;
const pad = (n) => String(n).padStart(2, '0');

async function scrollTo(page, target) {
  const current = await page.evaluate(() => window.scrollY);
  if (Math.abs(target - current) >= 1) await page.mouse.wheel(0, target - current);
  await page.waitForTimeout(SETTLE_MS);
  return page.evaluate(() => Math.round(window.scrollY));
}

async function runSet(browser, opts, width, reduced, shots) {
  const dirName = reduced ? `${width}-reduced` : String(width);
  await mkdir(join(opts.out, dirName), { recursive: true });
  const context = await browser.newContext({
    viewport: { width, height: VIEW_H },
    reducedMotion: reduced ? 'reduce' : 'no-preference',
  });
  try {
    const page = await context.newPage();
    let response;
    try {
      response = await page.goto(opts.url, { waitUntil: 'networkidle' });
    } catch (cause) {
      const err = new Error(`Could not open ${opts.url}: ${String(cause.message).split('\n')[0]}`, { cause });
      err.code = 'OPEN_FAILED';
      throw err;
    }
    if (response && response.status() >= 400) {
      const err = new Error(`Could not open ${opts.url}: HTTP ${response.status()}`);
      err.code = 'OPEN_FAILED';
      throw err;
    }
    await page.evaluate(() => document.fonts.ready);
    const add = async (kind, name, fullPage) => {
      const scrollY = await page.evaluate(() => Math.round(window.scrollY));
      const file = `${dirName}/${name}.png`;
      await page.screenshot({ path: join(opts.out, file), fullPage, animations: fullPage ? 'disabled' : 'allow' });
      shots.push({ width, reducedMotion: reduced, kind, scrollY: fullPage ? 0 : scrollY, file });
    };

    await add('full', 'full', true);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.mouse.move(width / 2, VIEW_H / 2);
    const maxScroll = Math.max(0, (await page.evaluate(() => document.documentElement.scrollHeight)) - VIEW_H);

    const count = maxScroll < 1 ? 1 : opts.steps;
    for (let i = 1; i <= count; i++) {
      await scrollTo(page, maxScroll < 1 ? 0 : (maxScroll * i) / count);
      await add('step', `step-${pad(i)}`, false);
    }

    if (opts.dense) {
      const { from, to } = opts.dense;
      let n = 0;
      for (let y = from; y <= to && n < DENSE_MAX; y += DENSE_GAP) {
        n++;
        await scrollTo(page, y);
        await add('dense', `dense-${pad(n)}`, false);
      }
    }
  } finally {
    await context.close();
  }
}

export async function capture(opts) {
  const o = { widths: [1440, 768, 390], steps: 8, reducedMotion: false, ...opts };
  if (!o.url || !o.out) throw new Error('capture needs url and out');
  const pw = await loadPlaywright();
  const browser = await launchChromium(pw);
  const shots = [];
  try {
    for (const width of o.widths) {
      await runSet(browser, o, width, false, shots);
      if (o.reducedMotion) await runSet(browser, o, width, true, shots);
    }
  } finally {
    await browser.close();
  }
  const manifest = { url: o.url, takenAt: new Date().toISOString(), shots };
  await mkdir(o.out, { recursive: true });
  await writeFile(join(o.out, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  return manifest;
}

function parseArgs(argv) {
  const a = { widths: undefined, steps: undefined, reducedMotion: false };
  const num = (v, name) => {
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0) throw new Error(`bad value for ${name}: ${v}`);
    return n;
  };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    const v = () => {
      if (i + 1 >= argv.length) throw new Error(`missing value for ${k}`);
      return argv[++i];
    };
    if (k === '--url') a.url = v();
    else if (k === '--out') a.out = v();
    else if (k === '--widths') a.widths = v().split(',').map((w) => num(w, '--widths'));
    else if (k === '--steps') a.steps = num(v(), '--steps');
    else if (k === '--reduced-motion') a.reducedMotion = true;
    else if (k === '--dense-from') a.denseFrom = num(v(), k);
    else if (k === '--dense-to') a.denseTo = num(v(), k);
    else throw new Error(`unknown option ${k}`);
  }
  if (!a.url || !a.out) throw new Error('--url and --out are required');
  if ((a.denseFrom === undefined) !== (a.denseTo === undefined)) throw new Error('--dense-from and --dense-to go together');
  const opts = { url: a.url, out: a.out, reducedMotion: a.reducedMotion };
  if (a.widths) opts.widths = a.widths;
  if (a.steps) opts.steps = a.steps;
  if (a.denseFrom !== undefined) opts.dense = { from: a.denseFrom, to: a.denseTo };
  return opts;
}

async function main() {
  const usage = 'usage: node capture.mjs --url <url> --out <dir> [--widths 1440,768,390] [--steps 8] [--reduced-motion] [--dense-from <px> --dense-to <px>]';
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (e) {
    process.stderr.write(`${e.message}\n${usage}\n`);
    process.exit(2);
  }
  try {
    await capture(opts);
    process.stdout.write(join(opts.out, 'manifest.json') + '\n');
  } catch (e) {
    if (e.code === 'NO_PLAYWRIGHT' || e.code === 'NO_BROWSER') {
      process.stderr.write(explain(e) + '\n');
      process.exit(3);
    }
    process.stderr.write(`${String(e.message).split('\n')[0]}\n`);
    process.exit(4);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
