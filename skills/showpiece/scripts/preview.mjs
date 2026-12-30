// Render the actual standalone concepts before the pick. Findings are prompts for visual review.
import { mkdir, readdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { explain, launchChromium, loadPlaywright } from './lib/browser.mjs';
import { isMain } from './lib/is-main.mjs';

// Runs in the page. CSS font-size alone misses viewBox scaling and nested transforms.
function inspectGraphics() {
  const findings = [];
  const hidden = (el) => {
    for (let node = el; node; node = node.parentElement) {
      const css = getComputedStyle(node);
      if (css.display === 'none' || css.visibility === 'hidden' || css.opacity === '0') return true;
    }
    return false;
  };
  for (const [i, svg] of [...document.querySelectorAll('svg')].entries()) {
    if (svg.ownerSVGElement || hidden(svg)) continue;
    const rect = svg.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) continue;
    const label = svg.id ? '#' + svg.id : 'svg ' + (i + 1);
    const small = [];
    for (const text of svg.querySelectorAll('text, tspan')) {
      if (hidden(text) || !text.getBoundingClientRect().width || !text.textContent.trim()) continue;
      const m = text.getScreenCTM();
      if (!m) continue;
      const size = parseFloat(getComputedStyle(text).fontSize) * Math.hypot(m.c, m.d);
      if (size > 0 && size < 12) small.push({ text: text.textContent.trim().slice(0, 48), px: +size.toFixed(1) });
    }
    if (small.length) findings.push({ label, issue: 'small-svg-text', examples: small.sort((a, b) => a.px - b.px).slice(0, 3) });
    // Bound the drawing, not empty margins inside the viewBox. Intentional bleeds are common.
    const m = svg.getScreenCTM();
    if (!m) continue;
    const { x, y, width, height } = svg.getBBox();
    if (!width || !height) continue;
    const points = [[x, y], [x + width, y], [x, y + height], [x + width, y + height]]
      .map(([a, b]) => new DOMPoint(a, b).matrixTransform(m));
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const edges = new Set();
    for (let node = svg; node; node = node.parentElement) {
      const css = getComputedStyle(node);
      const box = node.getBoundingClientRect();
      if (['hidden', 'clip'].includes(css.overflowX)) {
        if (Math.min(...xs) < box.left - 1) edges.add('left');
        if (Math.max(...xs) > box.right + 1) edges.add('right');
      }
      if (['hidden', 'clip'].includes(css.overflowY)) {
        if (Math.min(...ys) < box.top - 1) edges.add('top');
        if (Math.max(...ys) > box.bottom + 1) edges.add('bottom');
      }
    }
    if (edges.size) findings.push({ label, issue: 'possible-svg-crop', edges: [...edges] });
  }
  return findings;
}

export async function preview(job) {
  const root = join(job, 'concepts');
  const dirs = (await readdir(root, { withFileTypes: true }))
    .filter((e) => e.isDirectory() && !e.name.startsWith('.')).map((e) => e.name).sort();
  if (!dirs.length) throw new Error('No concepts in ' + root);
  const browser = await launchChromium(await loadPlaywright());
  const results = [];
  try {
    for (const id of dirs) {
      for (const [width, height] of [[1440, 900], [390, 844]]) {
        const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
        try {
          const errors = [];
          page.on('pageerror', (e) => errors.push(e.message.slice(0, 180)));
          await page.goto(pathToFileURL(join(root, id, 'index.html')).href, { waitUntil: 'load', timeout: 15000 });
          await page.evaluate(() => document.fonts.ready);
          const dir = join(job, 'captures', 'concepts', id);
          await mkdir(dir, { recursive: true });
          const file = join(dir, width + '.png');
          await page.screenshot({ path: file, animations: 'disabled', timeout: 10000 });
          results.push({ id, width, height, file, findings: await page.evaluate(inspectGraphics), errors });
        } finally {
          await page.close();
        }
      }
    }
    return results;
  } finally {
    await browser.close();
  }
}

if (isMain(import.meta.url)) {
  if (process.argv.length !== 3) {
    process.stderr.write('usage: node preview.mjs <jobDir>\n');
    process.exitCode = 2;
  } else {
    try {
      const results = await preview(resolve(process.argv[2]));
      process.stdout.write(JSON.stringify(results, null, 2) + '\n');
    } catch (err) {
      process.stderr.write(explain(err) + '\n');
      process.exitCode = ['NO_PLAYWRIGHT', 'NO_BROWSER'].includes(err.code) ? 3 : 4;
    }
  }
}
