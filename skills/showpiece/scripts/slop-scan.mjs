// Pattern scan: finds common generated-page defaults in source files, using library/slop-catalog.json.
// A rule matches by its regular expressions, and a rule with "colorMatch" also by the colours a file uses, read as
// OKLCH from any notation (see "colours" below), so a palette written as oklch() or hsl() is judged like hex.
// Usage: node slop-scan.mjs <path...> [--accepted id,id] [--json]
//   exit 0 nothing found, 1 findings, 2 usage or unreadable path
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMain } from './lib/is-main.mjs';

const CATALOG = fileURLToPath(new URL('../library/slop-catalog.json', import.meta.url));
const EXTENSIONS = new Set(['.html', '.css', '.scss', '.js', '.jsx', '.ts', '.tsx', '.vue', '.svelte', '.astro']);
const SKIP_DIRS = new Set(['node_modules', 'dist', 'build', '.next']);
const JOB_SKIP = new Set(['refs', 'captures']);
export const MAX_BYTES = 512 * 1024;
const EXCERPT_MAX = 159;

// Catalog rule fields: id, generation, title, why, pattern (regular expression), fileTypes, and optionally flags,
// minCount, sameMatch, alsoPattern (must also match somewhere in the file) and colorMatch:
//   { "in": "gradient" | "background", "groups": [[range, ...], ...] }
// Every group needs a colour that fits one of its ranges. With "gradient" all of them sit inside one CSS gradient.
// With "background" the first group's colour paints a surface (a background declaration, a bg-[...] class, or a
// custom property named for a surface such as --bg or --paper) and the other groups' colours sit anywhere in the file.
// A range limits lightness [min, max] (0 to 1), chroma [min, max] and hue [from, to) in degrees, wrapping past 360
// when from > to; a key left out does not limit.
export function loadCatalog() {
  return JSON.parse(readFileSync(CATALOG, 'utf8')).map((rule) => ({
    ...rule,
    re: new RegExp(rule.pattern, [...new Set(`g${rule.flags ?? 'i'}`)].join('')),
    alsoRe: rule.alsoPattern ? new RegExp(rule.alsoPattern, rule.flags ?? 'i') : null,
  }));
}

// A directory below the scanned root that is never scanned. A project's .showpiece/ holds the concepts the user did
// not choose, so it is scanned only when the path given points at it or inside it.
function skipDir(dir) {
  const parts = path.resolve(dir).split(path.sep);
  const name = parts[parts.length - 1];
  return SKIP_DIRS.has(name) || name === '.showpiece' || (JOB_SKIP.has(name) && parts[parts.length - 3] === '.showpiece');
}

function collect(target, out) {
  const stat = statSync(target);
  if (stat.isFile()) {
    if (EXTENSIONS.has(path.extname(target).toLowerCase()) && stat.size <= MAX_BYTES) out.push(target);
    return;
  }
  for (const entry of readdirSync(target, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const full = path.join(target, entry.name);
    if (entry.isDirectory()) {
      if (!skipDir(full)) collect(full, out);
    } else if (entry.isFile()) {
      collect(full, out);
    }
  }
}

function excerptAt(text, index) {
  const start = text.lastIndexOf('\n', index - 1) + 1;
  let end = text.indexOf('\n', index);
  if (end < 0) end = text.length;
  let line = text.slice(start, end);
  if (line.length > EXCERPT_MAX) {
    const from = Math.max(0, index - start - 60);
    line = line.slice(from, from + EXCERPT_MAX);
  }
  return line.replace(/\s+/g, ' ').trim().slice(0, EXCERPT_MAX);
}


// ---- colours ----
// Colour values read as OKLCH (l 0..1, c, h in degrees), whatever notation the source uses, so a rule can judge
// a colour by lightness, chroma and hue: #rgb, #rgba, #rrggbb, #rrggbbaa, rgb(), rgba(), hsl(), hsla(), oklch(), oklab().
const COLOR_RE = /(?<![\w&#-])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])|\b(?:rgba?|hsla?|oklch|oklab)\([^()]*\)/gi;

// A number with an optional unit: "50%" -> { n: 50, unit: '%' }; "none" counts as 0.
function num(token) {
  if (/^none$/i.test(token)) return { n: 0, unit: '' };
  const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(%|deg|rad|grad|turn)?$/i.exec(token);
  return m ? { n: Number(m[1]), unit: (m[2] ?? '').toLowerCase() } : null;
}
const PER_DEGREE = { '': 1, deg: 1, rad: 180 / Math.PI, grad: 0.9, turn: 360 };
const degrees = (v) => (v && v.unit !== '%' ? (((v.n * PER_DEGREE[v.unit]) % 360) + 360) % 360 : null);
const unit = (v, percentScale, plainScale = 1) => (v.unit === '%' ? (v.n / 100) * percentScale : v.n * plainScale);

function oklabFromSrgb([r, g, b]) {
  const lin = (x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
  const [R, G, B] = [r, g, b].map((x) => lin(Math.min(1, Math.max(0, x))));
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
const lchFromLab = ([l, a, b]) => ({ l, c: Math.hypot(a, b), h: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 });

function srgbFromHsl(h, s, l) {
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [f(0), f(8), f(4)];
}

// One colour token -> { l, c, h } in OKLCH, or null when it is not a colour this reads.
export function parseColor(token) {
  const t = String(token).trim().toLowerCase();
  if (t.startsWith('#')) {
    let hex = t.slice(1);
    if (!/^(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.test(hex)) return null;
    if (hex.length <= 4) hex = [...hex].map((ch) => ch + ch).join('');
    const rgb = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    return lchFromLab(oklabFromSrgb(rgb));
  }
  const m = /^(rgba?|hsla?|oklch|oklab)\(([^()]*)\)$/.exec(t);
  if (!m) return null;
  const parts = m[2].split('/')[0].trim().split(/[\s,]+/).filter(Boolean).slice(0, 3).map(num);
  if (parts.length < 3 || parts.some((p) => p === null)) return null;
  const [x, y, z] = parts;
  if (m[1].startsWith('rgb')) return lchFromLab(oklabFromSrgb(parts.map((p) => unit(p, 1, 1 / 255))));
  if (m[1].startsWith('hsl')) {
    const h = degrees(x);
    if (h === null) return null;
    return lchFromLab(oklabFromSrgb(srgbFromHsl(h, Math.min(1, unit(y, 1, 0.01)), Math.min(1, unit(z, 1, 0.01)))));
  }
  if (m[1] === 'oklch') {
    const h = degrees(z);
    if (h === null) return null;
    return { l: unit(x, 1), c: Math.max(0, unit(y, 0.4)), h };
  }
  return lchFromLab([unit(x, 1), unit(y, 0.4), unit(z, 0.4)]);
}

// [{ index, color }] for every colour token in text. A Tailwind arbitrary value writes its spaces as "_".
function colorsIn(text, offset = 0) {
  const out = [];
  for (const m of text.matchAll(COLOR_RE)) {
    const color = parseColor(m[0].replace(/_/g, ' '));
    if (color) out.push({ index: offset + m.index, color });
  }
  return out;
}

const inRange = (v, [min, max]) => v >= min && v <= max;
const inHue = (h, [from, to]) => (from <= to ? h >= from && h < to : h >= from || h < to);
const fits = (color, range) =>
  (!range.lightness || inRange(color.l, range.lightness)) && (!range.chroma || inRange(color.c, range.chroma)) && (!range.hue || inHue(color.h, range.hue));

// Index of the first colour that fits the first group, when every group has a fitting colour; else null.
// lists[i] holds the colours group i may use.
function groupsHit(lists, groups) {
  const firsts = groups.map((group, i) => lists[i].find((c) => group.some((range) => fits(c.color, range))));
  return firsts.every(Boolean) ? firsts[0].index : null;
}

// Replaces var(--name) with the values the file gives --name, two levels deep.
function varResolver(text) {
  const vars = new Map();
  for (const m of text.matchAll(/(--[\w-]+)\s*:\s*([^;{}]+)/g)) vars.set(m[1], [...(vars.get(m[1]) ?? []), m[2].trim()]);
  const once = (s) => s.replace(/var\(\s*(--[\w-]+)/g, (_, name) => `(${(vars.get(name) ?? []).join(' , ')}`);
  return (s) => once(once(s));
}

// The argument text of every CSS gradient, with var() resolved.
const GRADIENT_RE = /\b(?:repeating-)?(?:linear|radial|conic)-gradient\(/gi;
function gradients(text) {
  const resolve = varResolver(text);
  const out = [];
  for (const m of text.matchAll(GRADIENT_RE)) {
    let depth = 1;
    let i = m.index + m[0].length;
    for (; i < text.length && depth > 0 && !';{}'.includes(text[i]); i++) depth += text[i] === '(' ? 1 : text[i] === ')' ? -1 : 0;
    out.push({ index: m.index, body: resolve(text.slice(m.index + m[0].length, i)) });
  }
  return out;
}

// The colours a file paints surfaces with, each at the place that sets it: background declarations (CSS or a
// style object, var() resolved), Tailwind bg-[...] values, and custom properties named for a surface.
const SURFACE_RE = /\bbackground(?:-color|-image|Color|Image)?\s*:\s*([^;{}\n]+)|\bbg-\[([^\]\s]+)\]|(?<![\w-])--(?:color-)?(?:bg|background|paper|surface|canvas|page|cream|ivory|beige|parchment)(?:-[\w-]*)?\s*:\s*([^;{}]+)/gi;
function surfaceColors(text) {
  const resolve = varResolver(text);
  const out = [];
  for (const m of text.matchAll(SURFACE_RE)) {
    const value = m[1] !== undefined ? resolve(m[1]) : m[2] !== undefined ? m[2].replace(/_/g, ' ') : resolve(m[3]);
    for (const c of colorsIn(value)) out.push({ index: m.index, color: c.color });
  }
  return out;
}

// Index of the colour finding for a rule's colorMatch, or null.
function colorHit(colorMatch, text) {
  if (colorMatch.in === 'background') {
    const anywhere = colorsIn(text);
    return groupsHit([surfaceColors(text), ...colorMatch.groups.slice(1).map(() => anywhere)], colorMatch.groups);
  }
  for (const g of gradients(text)) {
    const colors = colorsIn(g.body);
    if (groupsHit(colorMatch.groups.map(() => colors), colorMatch.groups) !== null) return g.index;
  }
  return null;
}

// Index of a rule's first match in a file, or null when the rule does not apply. The colours are read only when the
// regular expressions find nothing.
function firstHit(rule, text) {
  const byPattern = patternHit(rule, text);
  if (byPattern !== null) return byPattern;
  return rule.colorMatch ? colorHit(rule.colorMatch, text) : null;
}

function patternHit(rule, text) {
  const matches = [...text.matchAll(rule.re)].filter((m) => m[0] !== '');
  if (matches.length === 0) return null;
  const min = rule.minCount ?? 1;
  if (rule.sameMatch) {
    const counts = new Map();
    for (const m of matches) counts.set(m[0].toLowerCase(), (counts.get(m[0].toLowerCase()) ?? 0) + 1);
    if (Math.max(...counts.values()) < min) return null;
  } else if (matches.length < min) {
    return null;
  }
  if (rule.alsoRe && !rule.alsoRe.test(text)) return null;
  return matches[0].index;
}

// One finding per rule per file, at the first match.
export function scan(paths, opts = {}) {
  const accepted = new Set(opts.accepted ?? []);
  const rules = loadCatalog().filter((r) => !accepted.has(r.id));
  const files = [];
  for (const p of paths) collect(p, files);
  const findings = [];
  const seen = new Set();
  for (const file of files) {
    if (seen.has(path.resolve(file))) continue;
    seen.add(path.resolve(file));
    const text = readFileSync(file, 'utf8');
    const ext = path.extname(file).toLowerCase();
    for (const rule of rules) {
      if (!rule.fileTypes.includes(ext)) continue;
      const index = firstHit(rule, text);
      if (index === null) continue;
      const line = text.slice(0, index).split('\n').length;
      findings.push({ id: rule.id, generation: rule.generation, file, line, excerpt: excerptAt(text, index) });
    }
  }
  return findings;
}

function usage(msg) {
  process.stderr.write(`${msg}\nUsage: node slop-scan.mjs <path...> [--accepted id,id] [--json]\n`);
  return 2;
}

function main(argv) {
  const paths = [];
  let accepted = [];
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') json = true;
    else if (a === '--accepted') {
      if (i + 1 >= argv.length) return usage('--accepted needs a comma-separated list of ids');
      accepted = argv[++i].split(',').map((s) => s.trim()).filter(Boolean);
    } else if (a.startsWith('--')) return usage(`unknown option ${a}`);
    else paths.push(a);
  }
  if (paths.length === 0) return usage('give at least one file or folder');
  for (const p of paths) if (!existsSync(p)) return usage(`not found: ${p}`);
  const findings = scan(paths, { accepted });
  if (json) {
    process.stdout.write(`${JSON.stringify(findings, null, 2)}\n`);
  } else if (findings.length > 0) {
    const rules = new Map(loadCatalog().map((r) => [r.id, r]));
    for (const f of findings) process.stdout.write(`${f.file}:${f.line}  [${f.id}] ${f.excerpt}\n`);
    process.stdout.write('\n');
    for (const id of new Set(findings.map((f) => f.id))) process.stdout.write(`${id}: ${rules.get(id).why}\n`);
  }
  return findings.length > 0 ? 1 : 0;
}

if (isMain(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
