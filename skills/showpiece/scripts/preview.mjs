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

// Check short, verbatim facts chosen from the brief. Offscreen text, alternate labels and
// hidden explanations do not help someone looking at the opening view. This is a cue for
// inspection, not a claim about occlusion, contrast or the meaning of a paraphrase.
function missingFacts(expected) {
  const norm = (s) => s.normalize('NFC').replace(/\s+/g, '').toLowerCase();
  const missing = new Set(expected);
  const nodes = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (missing.size && nodes.nextNode()) {
    const node = nodes.currentNode;
    const parent = node.parentElement;
    if (!parent || parent.closest('script,style,template,svg title,svg desc')) continue;
    const value = norm(node.data);
    if (!value || ![...missing].some((s) => value.includes(norm(s)))) continue;
    if (!parent.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    range.selectNodeContents(node);
    const onScreen = [...range.getClientRects()].some((r) =>
      r.width > 1 && r.height > 1 && r.top < innerHeight && r.bottom > 0 && r.left < innerWidth && r.right > 0);
    if (onScreen) {
      for (const fact of missing) if (value.includes(norm(fact))) missing.delete(fact);
    }
  }
  return [...missing].map((text) => ({ issue: 'check-first-view', text }));
}

// Check the actual element. A header link bearing the form's label is a different promise.
function inspectIds(ids) {
  const findings = [];
  for (const id of ids) {
    const matches = document.querySelectorAll('#' + CSS.escape(id));
    const el = matches[0];
    let reason;
    if (matches.length !== 1) reason = matches.length ? 'duplicate' : 'missing';
    else {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || !el.checkVisibility({opacityProperty:true,visibilityProperty:true})) reason = 'hidden';
      else if (r.top < 0 || r.left < 0 || r.bottom > innerHeight || r.right > innerWidth) reason = 'outside viewport';
      else if (!el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))) reason = 'center covered';
    }
    if (reason) findings.push({ issue: 'check-first-element', id, reason });
  }
  return findings;
}

export async function preview(job, { offline = false, expected = [], ids = [] } = {}) {
  const root = join(job, 'concepts');
  const dirs = (await readdir(root, { withFileTypes: true }))
    .filter((e) => e.isDirectory() && !e.name.startsWith('.')).map((e) => e.name).sort();
  if (!dirs.length) throw new Error('No concepts in ' + root);
  const browser = await launchChromium(await loadPlaywright());
  const results = [];
  try {
    for (const id of dirs) {
      for (const [width, height] of [[1440, 900], [390, 844]]) {
        const page = await browser.newPage({
          viewport: { width, height }, reducedMotion: 'reduce',
          ...(offline ? { offline: true, serviceWorkers: 'block' } : {}),
        });
        try {
          const errors = [];
          const external = new Map();
          if (offline) {
            // Keep credentials, hostnames, paths and query strings out of the report.
            await page.context().route(/^https?:/i, (route) => {
              const kind = route.request().resourceType();
              external.set(kind, (external.get(kind) ?? 0) + 1);
              return route.abort();
            });
          }
          page.on('pageerror', (e) => errors.push(e.message.slice(0, 180)));
          await page.goto(pathToFileURL(join(root, id, 'index.html')).href, { waitUntil: 'load', timeout: 15000 });
          await page.evaluate(() => document.fonts.ready);
          const dir = join(job, 'captures', 'concepts', id);
          await mkdir(dir, { recursive: true });
          const file = join(dir, width + '.png');
          await page.screenshot({ path: file, animations: 'disabled', timeout: 10000 });
          const findings = await page.evaluate(inspectGraphics);
          if (expected.length) findings.push(...await page.evaluate(missingFacts, expected));
          if (ids.length) findings.push(...await page.evaluate(inspectIds, ids));
          if (external.size) findings.push({ issue: 'offline-request', counts: Object.fromEntries(external) });
          results.push({ id, width, height, file, findings, errors });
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
  const args = process.argv.slice(2);
  const expected = [];
  const ids = [];
  let job, offline = false, invalid = false;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--offline' && !offline) offline = true;
    else if (arg === '--expect' && args[i + 1]?.trim() && !args[i + 1].startsWith('--')) expected.push(args[++i]);
    else if (arg === '--expect-id' && args[i + 1]?.trim() && !args[i + 1].startsWith('--')) ids.push(args[++i]);
    else if (arg.startsWith('--') || job) invalid = true;
    else job = arg;
  }
  if (!job || invalid) {
    process.stderr.write('usage: node preview.mjs <jobDir> [--offline] [--expect <text> ...] [--expect-id <id> ...]\n');
    process.exitCode = 2;
  } else {
    try {
      const results = await preview(resolve(job), { offline, expected, ids });
      process.stdout.write(JSON.stringify(results, null, 2) + '\n');
    } catch (err) {
      process.stderr.write(explain(err) + '\n');
      process.exitCode = ['NO_PLAYWRIGHT', 'NO_BROWSER'].includes(err.code) ? 3 : 4;
    }
  }
}
