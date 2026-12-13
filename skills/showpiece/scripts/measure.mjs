#!/usr/bin/env node
// Numeric checks on a rendered page: contrast, type scale, font count, accent area, motion,
// tap targets, horizontal overflow and reduced motion. A result outside its threshold is
// reported as needs-reason (fix it or write down why), never as a failure.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadPlaywright, launchChromium, explain } from './lib/browser.mjs';
import { DIRECTION_DEFAULTS } from './gate.mjs';

const VIEW_H = 900;
const SETTLE_MS = 300;
const FONT_WAIT_MS = 10000;
const BODY_MIN = 4.5;
const LARGE_MIN = 3;
const FAMILY_MAX = 3;
const TAP_MIN = 44;
const ACCENT_DELTA_E = 10;
const HEADING_WIDTH = 1440;
const MOBILE_WIDTH = 390;
const INTERACTIVE = 'a, button, [role=button], input, select, summary';
const IDS = ['contrast-body', 'contrast-large', 'heading-ratio', 'heading-line-height', 'font-family-count', 'accent-area', 'motion-duration', 'tap-target', 'overflow-x', 'reduced-motion'];
const RANK = { 'needs-reason': 2, pass: 1, 'n/a': 0 };

// ---------- direction and widths ----------

function resolveDirection(direction) {
  const d = direction && typeof direction === 'object' ? direction : {};
  const num = (key) => (typeof d[key] === 'number' && Number.isFinite(d[key]) && d[key] >= 0 ? d[key] : DIRECTION_DEFAULTS[key]);
  return {
    accentColors: Array.isArray(d.accentColors) ? d.accentColors.filter((c) => typeof c === 'string' && c.trim()) : [...DIRECTION_DEFAULTS.accentColors],
    headingRatioMin: num('headingRatioMin'),
    headingLineHeightMax: num('headingLineHeightMax'),
    motionMaxMs: num('motionMaxMs'),
    accentAreaWarn: num('accentAreaWarn'),
    widths: d.widths,
  };
}

function pickWidths(list) {
  const ok = Array.isArray(list) ? list.filter((w) => typeof w === 'number' && Number.isFinite(w) && w > 0).map(Math.round) : [];
  return ok.length ? [...new Set(ok)] : [...DIRECTION_DEFAULTS.widths];
}

// ---------- colour maths (WCAG 2.x relative luminance) ----------

const channel = (v) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const luminance = ([r, g, b]) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
const over = (top, below) => {
  const a = top[3] ?? 1;
  return [0, 1, 2].map((i) => top[i] * a + below[i] * (1 - a)).concat(1);
};
function contrastRatio(fg, bg) {
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
const hex = (c) => '#' + c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const round = (v, places) => Math.round(v * 10 ** places) / 10 ** places;
const floor2 = (v) => Math.floor(v * 100) / 100;
const isLarge = (t) => t.size >= 24 || (t.size >= 18.66 && t.weight >= 700);

// ---------- in-page collectors (serialised into the page: no outside references) ----------

function collectPage({ interactive }) {
  const doc = document;
  const root = doc.body || doc.documentElement;
  const canvas = doc.createElement('canvas');
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  const colours = new Map();
  function rgba(css) {
    if (colours.has(css)) return colours.get(css);
    let out;
    const m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)\s*(?:[,/]\s*([\d.]+)(%?)\s*)?\)$/.exec(css || '');
    if (m) {
      out = [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : m[5] ? m[4] / 100 : +m[4]];
    } else {
      // other colour syntaxes (oklch(), color(), ...): let the canvas convert them to sRGB
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = 'rgba(0, 0, 0, 0)';
      ctx.fillStyle = css || 'rgba(0, 0, 0, 0)';
      ctx.fillRect(0, 0, 1, 1);
      const d = ctx.getImageData(0, 0, 1, 1).data;
      out = [d[0], d[1], d[2], d[3] / 255];
    }
    colours.set(css, out);
    return out;
  }
  const over = (t, b) => [0, 1, 2].map((i) => t[i] * t[3] + b[i] * (1 - t[3])).concat(1);

  // The page colour behind everything: the Canvas system colour in the root's colour scheme.
  const probe = doc.createElement('div');
  probe.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;background-color:Canvas';
  doc.documentElement.appendChild(probe);
  let base = rgba(getComputedStyle(probe).backgroundColor);
  probe.remove();
  if (base[3] < 1) base = over(base, [255, 255, 255, 1]);

  // Opaque backdrop of an element, composited up the ancestors; null when an image or gradient is behind.
  const backdrops = new Map();
  function backdrop(el) {
    if (!el) return base;
    if (backdrops.has(el)) return backdrops.get(el);
    const cs = getComputedStyle(el);
    let out;
    if (cs.backgroundImage && cs.backgroundImage !== 'none') out = null;
    else {
      const c = rgba(cs.backgroundColor);
      if (c[3] >= 1) out = c;
      else {
        const below = backdrop(el.parentElement);
        out = below && (c[3] > 0 ? over(c, below) : below);
      }
    }
    backdrops.set(el, out);
    return out;
  }

  const shown = (el) => !el.checkVisibility || el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true, opacityProperty: true, visibilityProperty: true });
  const visibility = new Map();
  function visible(el) {
    if (visibility.has(el)) return visibility.get(el);
    let ok = shown(el);
    if (ok) {
      const display = getComputedStyle(el).display;
      if (display !== 'contents' && display !== 'inline') {
        const b = el.getBoundingClientRect();
        if (b.width <= 1 || b.height <= 1) ok = false; // visually hidden (1px clip pattern)
      }
    }
    visibility.set(el, ok);
    return ok;
  }
  const describe = (el) => {
    const text = (el.textContent || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim();
    const name = el.tagName.toLowerCase() + (el.id ? '#' + el.id : '');
    return text ? name + ' "' + (text.length > 30 ? text.slice(0, 29) + '…' : text) + '"' : name;
  };

  // First family in each font-family list that actually renders.
  const GENERIC = new Set(['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-serif', 'ui-sans-serif', 'ui-monospace', 'ui-rounded', 'math', 'emoji', 'fangsong']);
  const unquote = (s) => s.trim().replace(/^(["'])(.*)\1$/, '$2');
  const SAMPLE = 'mmmmmmmmmmlli1WQ@#';
  const BASES = ['monospace', 'serif', 'sans-serif'];
  let baseWidths = null;
  function installed(token) {
    if (!baseWidths) baseWidths = BASES.map((b) => { ctx.font = '72px ' + b; return ctx.measureText(SAMPLE).width; });
    return BASES.some((b, i) => {
      ctx.font = '72px ' + b;
      ctx.font = '72px ' + token + ', ' + b; // an unparseable value leaves the base font in place
      return ctx.measureText(SAMPLE).width !== baseWidths[i];
    });
  }
  function faceState(lower) {
    let found = false;
    for (const f of doc.fonts) {
      if (unquote(f.family).toLowerCase() !== lower) continue;
      found = true;
      if (f.status === 'loaded') return 'loaded';
    }
    return found ? 'pending' : 'none';
  }
  const families = new Map();
  function firstFamily(list) {
    if (families.has(list)) return families.get(list);
    let out = 'serif'; // the browser's default when nothing in the list renders
    for (const token of (list.match(/"[^"]*"|'[^']*'|[^,]+/g) || []).map((s) => s.trim()).filter(Boolean)) {
      const name = unquote(token);
      const lower = name.toLowerCase();
      if (GENERIC.has(lower)) { out = lower; break; }
      const state = faceState(lower);
      if (state === 'loaded' || (state === 'none' && installed(token))) { out = name; break; }
    }
    families.set(list, out);
    return out;
  }

  // Visible text, grouped by the element that holds it.
  const range = doc.createRange();
  const groups = new Map();
  const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const chars = n.nodeValue.replace(/\s+/g, '').length;
    const el = n.parentElement;
    if (!chars || !el || !visible(el)) continue;
    range.selectNodeContents(n);
    const r = range.getBoundingClientRect();
    if (r.width < 1 || r.height < 1 || r.right <= 0 || r.bottom + scrollY <= 0) continue;
    groups.set(el, (groups.get(el) || 0) + chars);
  }
  const texts = [];
  const els = [];
  for (const [el, chars] of groups) {
    const cs = getComputedStyle(el);
    const fg = rgba(cs.webkitTextFillColor || cs.color);
    if (fg[3] === 0 && cs.backgroundImage === 'none') continue; // transparent text without a clipped background is not visible
    texts.push({
      fg,
      bg: backdrop(el),
      size: parseFloat(cs.fontSize) || 0,
      weight: parseFloat(cs.fontWeight) || 400,
      chars,
      family: firstFamily(cs.fontFamily || ''),
      h1: !!el.closest('h1'),
      label: describe(el),
    });
    els.push(el);
  }

  // The heading: the largest h1 text, or the largest text when there is no h1.
  let hi = -1;
  texts.forEach((t, i) => { if (t.h1 && (hi < 0 || t.size > texts[hi].size)) hi = i; });
  if (hi < 0) texts.forEach((t, i) => { if (hi < 0 || t.size > texts[hi].size) hi = i; });
  let heading = null;
  if (hi >= 0) {
    const el = els[hi];
    let px = parseFloat(getComputedStyle(el).lineHeight);
    if (!Number.isFinite(px)) { // line-height: normal depends on the font, so measure one line
      const line = doc.createElement('span');
      line.textContent = 'Hg';
      line.style.cssText = 'position:absolute;left:0;top:0;display:block;visibility:hidden;white-space:nowrap;line-height:normal;margin:0;padding:0;border:0';
      el.appendChild(line);
      px = line.getBoundingClientRect().height;
      line.remove();
    }
    heading = { index: hi, lineHeight: texts[hi].size > 0 && px > 0 ? px / texts[hi].size : null };
  }

  // Interactive elements: motion durations and tap target sizes.
  const toMs = (list) => Math.max(0, ...String(list || '').split(',').map((s) => {
    const v = parseFloat(s);
    if (!Number.isFinite(v)) return 0;
    return /ms\s*$/.test(s) ? v : /s\s*$/.test(s) ? v * 1000 : 0;
  }));
  function inlineInText(el, cs) {
    if (el.tagName !== 'A' || cs.display !== 'inline') return false;
    for (let p = el.parentElement; p; p = p.parentElement) {
      for (const n of p.childNodes) if (n.nodeType === 3 && n.nodeValue.trim()) return true;
      if (getComputedStyle(p).display !== 'inline') return false;
    }
    return false;
  }
  let controls = 0;
  const motion = { ms: 0, label: '' };
  const taps = [];
  for (const el of doc.querySelectorAll(interactive)) {
    if (!shown(el)) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 1 || rect.height <= 1) continue; // visually hidden, e.g. a skip link before focus
    controls++;
    const cs = getComputedStyle(el);
    const animated = String(cs.animationName || 'none').split(',').some((s) => s.trim() !== 'none');
    const ms = Math.max(toMs(cs.transitionDuration), animated ? toMs(cs.animationDuration) : 0);
    if (ms > motion.ms) { motion.ms = ms; motion.label = describe(el); }
    if (inlineInText(el, cs)) continue;
    let w = rect.width;
    let h = rect.height;
    for (const label of el.labels || []) { // a label enlarges the target of its input
      const b = label.getBoundingClientRect();
      if (Math.min(b.width, b.height) > Math.min(w, h)) { w = b.width; h = b.height; }
    }
    taps.push({ w, h, label: describe(el) });
  }

  return {
    texts,
    heading,
    controls,
    motion,
    taps,
    overflow: { scrollWidth: doc.documentElement.scrollWidth, clientWidth: doc.documentElement.clientWidth },
    animations: doc.getAnimations().filter((a) => a.playState === 'running').length,
  };
}

const runningAnimations = () => document.getAnimations().filter((a) => a.playState === 'running').length;

// Runs in a blank page: turns CSS colour strings into sRGB bytes (null when unreadable).
function parseColours(list) {
  const ctx = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true });
  return list.map((css) => {
    ctx.fillStyle = '#000000';
    ctx.fillStyle = css;
    const first = ctx.fillStyle;
    ctx.fillStyle = '#ffffff';
    ctx.fillStyle = css;
    if (ctx.fillStyle !== first) return null; // the value was rejected both times
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    return d[3] ? [d[0], d[1], d[2]] : null;
  });
}

// Runs in a blank page: decodes a PNG with canvas and returns the share of pixels near an accent (CIE76 delta E).
async function accentShare({ png, accents, maxDelta }) {
  const bin = atob(png);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const bmp = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
  const ctx = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bmp, 0, 0);
  const data = ctx.getImageData(0, 0, bmp.width, bmp.height).data;
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
  const lab = (r, g, b) => {
    const [R, G, B] = [lin(r), lin(g), lin(b)];
    const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047);
    const y = f(0.2126 * R + 0.7152 * G + 0.0722 * B);
    const z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
    return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  };
  const targets = accents.map(([r, g, b]) => lab(r, g, b));
  const limit = maxDelta * maxDelta;
  const seen = new Map();
  let hits = 0;
  for (let i = 0; i < data.length; i += 4) {
    const key = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
    let hit = seen.get(key);
    if (hit === undefined) {
      const p = lab(data[i], data[i + 1], data[i + 2]);
      hit = targets.some((t) => (t[0] - p[0]) ** 2 + (t[1] - p[1]) ** 2 + (t[2] - p[2]) ** 2 <= limit);
      seen.set(key, hit);
    }
    if (hit) hits++;
  }
  const total = data.length / 4;
  return total ? hits / total : 0;
}

// ---------- browser work ----------

async function openPage(browser, url, width, reduced) {
  const context = await browser.newContext({
    viewport: { width, height: VIEW_H },
    reducedMotion: reduced ? 'reduce' : 'no-preference',
  });
  try {
    const page = await context.newPage();
    let response;
    try {
      response = await page.goto(url, { waitUntil: 'networkidle' });
    } catch (cause) {
      const err = new Error('Could not open ' + url + ': ' + String(cause.message).split('\n')[0], { cause });
      err.code = 'OPEN_FAILED';
      throw err;
    }
    if (response && response.status() >= 400) {
      const err = new Error('Could not open ' + url + ': HTTP ' + response.status());
      err.code = 'OPEN_FAILED';
      throw err;
    }
    const fontsReady = () => page.evaluate((ms) => Promise.race([
      document.fonts.ready.then(() => true),
      new Promise((done) => setTimeout(() => done(false), ms)),
    ]), FONT_WAIT_MS);
    await fontsReady();
    await page.waitForTimeout(SETTLE_MS);
    const fontsSettled = await fontsReady();
    return { context, page, fontsSettled };
  } catch (err) {
    await context.close();
    throw err;
  }
}

async function measureWidth(browser, url, width, decoder, accents) {
  const { context, page, fontsSettled } = await openPage(browser, url, width, false);
  try {
    const data = await page.evaluate(collectPage, { interactive: INTERACTIVE });
    data.fontsSettled = fontsSettled;
    data.accent = null;
    if (accents.length) {
      // last, because disabling animations for the shot changes what is running
      const png = (await page.screenshot({ animations: 'disabled' })).toString('base64');
      data.accent = await decoder.evaluate(accentShare, { png, accents, maxDelta: ACCENT_DELTA_E });
    }
    return data;
  } finally {
    await context.close();
  }
}

async function countReduced(browser, url, width) {
  const { context, page } = await openPage(browser, url, width, true);
  try {
    return await page.evaluate(runningAnimations);
  } finally {
    await context.close();
  }
}

// ---------- judging ----------

const result = (id, width, status, value, threshold, detail, score = 0) => ({ id, width, status, value, threshold, detail, score });
const na = (id, width, threshold, detail) => result(id, width, 'n/a', null, threshold, detail);
const verdict = (ok) => (ok ? 'pass' : 'needs-reason');

function contrastChecks(width, data) {
  const measured = data.texts.filter((t) => t.bg);
  const skipped = data.texts.length - measured.length;
  const note = skipped ? ' ' + skipped + ' text element(s) over a background image or gradient were left out.' : '';
  return [['contrast-body', false, BODY_MIN], ['contrast-large', true, LARGE_MIN]].map(([id, large, min]) => {
    if (!data.texts.length) return na(id, width, min, 'No visible text.');
    let worst = null;
    for (const t of measured.filter((x) => isLarge(x) === large)) {
      const fg = t.fg[3] < 1 ? over(t.fg, t.bg) : t.fg;
      const ratio = contrastRatio(fg, t.bg);
      if (!worst || ratio < worst.ratio) worst = { ratio, t, fg };
    }
    const kind = large ? 'large text (24px+, or 18.66px+ at weight 700+)' : 'body text';
    if (!worst) return na(id, width, min, 'No ' + kind + ' measured.' + note);
    const { ratio, t, fg } = worst;
    return result(id, width, verdict(ratio >= min), floor2(ratio), min,
      'Lowest ' + kind + ': ' + t.label + ', ' + hex(fg) + ' on ' + hex(t.bg) + '.' + note, -ratio);
  });
}

function familyCheck(width, data) {
  const id = 'font-family-count';
  const threshold = '1-' + FAMILY_MAX;
  if (!data.texts.length) return na(id, width, threshold, 'No visible text.');
  const names = new Map();
  for (const t of data.texts) if (!names.has(t.family.toLowerCase())) names.set(t.family.toLowerCase(), t.family);
  const count = names.size;
  const late = data.fontsSettled ? '' : ' Web fonts were still loading after ' + FONT_WAIT_MS / 1000 + 's.';
  return result(id, width, verdict(count >= 1 && count <= FAMILY_MAX), count, threshold,
    'First rendered family per text: ' + [...names.values()].join(', ') + '.' + late, count);
}

function headingChecks(width, data, dir) {
  const ids = [['heading-ratio', dir.headingRatioMin], ['heading-line-height', dir.headingLineHeightMax]];
  if (!data) return ids.map(([id, th]) => na(id, null, th, HEADING_WIDTH + ' is not among the measured widths.'));
  if (!data.texts.length || !data.heading) return ids.map(([id, th]) => na(id, width, th, 'No visible text.'));
  const chars = new Map();
  for (const t of data.texts) chars.set(round(t.size, 2), (chars.get(round(t.size, 2)) || 0) + t.chars);
  const bodySize = [...chars].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
  const h = data.texts[data.heading.index];
  const what = (h.h1 ? '' : 'no h1, so the largest text: ') + h.label + ' at ' + round(h.size, 2) + 'px';
  const out = [];
  if (bodySize > 0) {
    const ratio = round(h.size / bodySize, 2);
    out.push(result('heading-ratio', width, verdict(ratio >= dir.headingRatioMin), ratio, dir.headingRatioMin,
      'Heading ' + what + ' over body text at ' + bodySize + 'px (the size with the most characters).'));
  } else out.push(na('heading-ratio', width, dir.headingRatioMin, 'Body text has no size.'));
  const lh = data.heading.lineHeight;
  if (Number.isFinite(lh)) {
    const v = round(lh, 2);
    out.push(result('heading-line-height', width, verdict(v <= dir.headingLineHeightMax), v, dir.headingLineHeightMax,
      'Line height of ' + what + ' as a multiple of its size.'));
  } else out.push(na('heading-line-height', width, dir.headingLineHeightMax, 'Line height could not be read.'));
  return out;
}

function accentCheck(width, data, dir, parsed) {
  const id = 'accent-area';
  const ignored = parsed.filter((p) => !p.rgb).map((p) => p.css);
  const note = ignored.length ? ' Unreadable colours ignored: ' + ignored.join(', ') + '.' : '';
  if (!dir.accentColors.length) return na(id, null, dir.accentAreaWarn, 'No accentColors in the direction.');
  if (ignored.length === parsed.length) return na(id, null, dir.accentAreaWarn, 'No readable accentColors.' + note);
  const share = data.accent;
  return result(id, width, verdict(share <= dir.accentAreaWarn), round(share, 3), dir.accentAreaWarn,
    'Share of first-screen pixels within delta E ' + ACCENT_DELTA_E + ' of ' + parsed.filter((p) => p.rgb).map((p) => p.css).join(', ') + '.' + note, share);
}

function motionCheck(width, data, dir) {
  const id = 'motion-duration';
  if (!data.controls) return na(id, width, dir.motionMaxMs, 'No visible interactive elements.');
  const ms = round(data.motion.ms, 1);
  const where = data.motion.label ? ' (' + data.motion.label + ')' : '';
  return result(id, width, verdict(ms <= dir.motionMaxMs), Math.round(ms), dir.motionMaxMs,
    'Longest transition or animation on an interactive element' + where + '.', ms);
}

function tapCheck(data) {
  const id = 'tap-target';
  const threshold = TAP_MIN + 'x' + TAP_MIN;
  if (!data) return na(id, null, threshold, MOBILE_WIDTH + ' is not among the measured widths.');
  if (!data.taps.length) return na(id, MOBILE_WIDTH, threshold, 'No interactive elements outside running text.');
  const size = (t) => round(t.w, 1) + 'x' + round(t.h, 1);
  const small = data.taps.filter((t) => round(t.w, 1) < TAP_MIN || round(t.h, 1) < TAP_MIN);
  const smallest = data.taps.reduce((a, b) => (Math.min(b.w, b.h) < Math.min(a.w, a.h) ? b : a));
  const detail = small.length
    ? small.length + ' of ' + data.taps.length + ' under ' + threshold + ': ' + small.slice(0, 3).map((t) => t.label + ' ' + size(t)).join('; ') + (small.length > 3 ? '; …' : '') + '.'
    : 'All ' + data.taps.length + ' targets are at least ' + threshold + ' (links inside running text are left out).';
  return result(id, MOBILE_WIDTH, verdict(!small.length), size(smallest), threshold, detail);
}

function overflowCheck(data) {
  const id = 'overflow-x';
  if (!data) return na(id, null, null, MOBILE_WIDTH + ' is not among the measured widths.');
  const { scrollWidth, clientWidth } = data.overflow;
  const over = scrollWidth - clientWidth;
  return result(id, MOBILE_WIDTH, verdict(over <= 0), scrollWidth, clientWidth,
    over > 0 ? 'The page is ' + over + 'px wider than the viewport.' : 'No horizontal overflow.');
}

function reducedCheck(width, normal, reduced) {
  const ok = normal === 0 || reduced < normal;
  return result('reduced-motion', width, verdict(ok), reduced, normal === 0 ? 0 : '< ' + normal,
    normal === 0
      ? 'No running animations, with or without reduced motion.'
      : normal + ' running animation(s) normally, ' + reduced + ' with prefers-reduced-motion: reduce.');
}

// Keeps the worst result of a check across widths: needs-reason first, then the higher score.
function worst(list) {
  return list.reduce((a, b) => (RANK[b.status] > RANK[a.status] || (RANK[b.status] === RANK[a.status] && b.score > a.score) ? b : a));
}

// ---------- public API ----------

// measure({ url, direction?, widths? }) -> { url, measuredAt, checks: [{ id, width, status, value, threshold, detail }] }
// status is 'pass', 'needs-reason' or 'n/a'. direction is the job's direction.json; missing fields use the defaults.
// Each check keeps its worst result across the widths; heading checks run at 1440 only, tap-target and overflow-x at 390 only.

export async function measure(opts = {}) {
  if (!opts.url) throw new Error('measure needs url');
  const dir = resolveDirection(opts.direction);
  const widths = pickWidths(opts.widths ?? dir.widths);
  const pw = await loadPlaywright();
  const browser = await launchChromium(pw);
  const perWidth = new Map();
  let parsed = [];
  let reduced = 0;
  try {
    const decoder = await browser.newPage();
    if (dir.accentColors.length) {
      const rgb = await decoder.evaluate(parseColours, dir.accentColors);
      parsed = dir.accentColors.map((css, i) => ({ css, rgb: rgb[i] }));
    }
    const accents = parsed.filter((p) => p.rgb).map((p) => p.rgb);
    for (const width of widths) perWidth.set(width, await measureWidth(browser, opts.url, width, decoder, accents));
    reduced = await countReduced(browser, opts.url, widths[0]);
  } finally {
    await browser.close();
  }

  const all = [];
  for (const [width, data] of perWidth) {
    all.push(...contrastChecks(width, data), familyCheck(width, data), accentCheck(width, data, dir, parsed), motionCheck(width, data, dir));
  }
  all.push(...headingChecks(HEADING_WIDTH, perWidth.get(HEADING_WIDTH), dir));
  all.push(tapCheck(perWidth.get(MOBILE_WIDTH)), overflowCheck(perWidth.get(MOBILE_WIDTH)));
  all.push(reducedCheck(widths[0], perWidth.get(widths[0]).animations, reduced));

  const checks = IDS.map((id) => {
    const { score, ...c } = worst(all.filter((x) => x.id === id));
    for (const k of ['value', 'threshold']) if (typeof c[k] === 'number' && !Number.isFinite(c[k])) c[k] = null;
    return c;
  });
  return { url: opts.url, measuredAt: new Date().toISOString(), checks };
}

// ---------- CLI ----------

function table(report) {
  const head = ['check', 'width', 'status', 'value', 'threshold', 'detail'];
  const rows = [head, ...report.checks.map((c) => [c.id, c.width ?? '-', c.status, c.value ?? '-', c.threshold ?? '-', c.detail].map(String))];
  const widths = head.map((_, i) => Math.max(...rows.map((r) => r[i].length)));
  const lines = rows.map((r) => r.map((cell, i) => (i === r.length - 1 ? cell : cell.padEnd(widths[i]))).join('  ').trimEnd());
  const count = (s) => report.checks.filter((c) => c.status === s).length;
  return [report.url, ...lines, count('pass') + ' pass, ' + count('needs-reason') + ' needs-reason, ' + count('n/a') + ' n/a'].join('\n') + '\n';
}

function parseArgs(argv) {
  const a = {};
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    const v = () => {
      if (i + 1 >= argv.length) throw new Error('missing value for ' + k);
      return argv[++i];
    };
    if (k === '--url') a.url = v();
    else if (k === '--direction') a.direction = v();
    else if (k === '--out') a.out = v();
    else if (k === '--widths') {
      a.widths = v().split(',').map((w) => {
        const n = Number(w);
        if (!Number.isFinite(n) || n <= 0) throw new Error('bad value for --widths: ' + w);
        return n;
      });
    } else throw new Error('unknown option ' + k);
  }
  if (!a.url) throw new Error('--url is required');
  return a;
}

async function main() {
  const usage = 'usage: node measure.mjs --url <url> [--direction <direction.json>] [--out <report.json>] [--widths 1440,768,390]';
  let args;
  let direction;
  try {
    args = parseArgs(process.argv.slice(2));
    if (args.direction) {
      try {
        direction = JSON.parse(await readFile(resolve(args.direction), 'utf8'));
      } catch (e) {
        throw new Error('could not read --direction ' + args.direction + ': ' + String(e.message).split('\n')[0]);
      }
    }
  } catch (e) {
    process.stderr.write(e.message + '\n' + usage + '\n');
    process.exit(2);
  }
  let report;
  try {
    report = await measure({ url: args.url, direction, widths: args.widths });
  } catch (e) {
    if (e.code === 'NO_PLAYWRIGHT' || e.code === 'NO_BROWSER') {
      process.stderr.write(explain(e) + '\n');
      process.exit(3);
    }
    process.stderr.write(String(e.message).split('\n')[0] + '\n');
    process.exit(4);
  }
  if (args.out) {
    const out = resolve(args.out);
    await mkdir(dirname(out), { recursive: true });
    await writeFile(out, JSON.stringify(report, null, 2) + '\n');
  }
  process.stdout.write(table(report));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
