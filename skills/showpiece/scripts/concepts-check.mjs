// Concepts check: are the concepts far enough apart, and the comparison board that shows them.
// Usage: node concepts-check.mjs <jobDir> [--fixed typeVoice,colorAnchor] [--extend]
//   exit 0 pass (prints the board path), 1 problems (prints them, writes no board), 2 usage or no job folder
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMain } from './lib/is-main.mjs';
import { parseSections, isFilled } from './lib/md.mjs';

export const AXES = ['layout', 'typeVoice', 'colorAnchor', 'wowType', 'density', 'motionLevel'];
export const WOW_TYPES = ['product-demo', 'scroll-narrative', 'object-3d', 'type-led', 'material', 'frame-break'];
export const MOTION_LEVELS = ['M0', 'M1', 'M2', 'M3'];

const REQUIRED = ['id', 'name', 'oneLiner', ...AXES.map((a) => `axes.${a}`), 'fonts.display', 'fonts.body', 'colors.base', 'colors.support', 'colors.accent'];
const BOARD_TEMPLATE = fileURLToPath(new URL('../templates/concept-board.html', import.meta.url));

const get = (obj, dotted) => dotted.split('.').reduce((o, k) => (o !== null && typeof o === 'object' ? o[k] : undefined), obj);
const isText = (v) => typeof v === 'string' && v.trim() !== '';
const norm = (v) => String(v ?? '').trim().replace(/\s+/g, ' ').toLowerCase();

// Every non-hidden folder under concepts/ is a concept: { dir, data } or { dir, error }.
function loadConcepts(jobDir) {
  const root = path.join(jobDir, 'concepts');
  if (!existsSync(root)) return [];
  const dirs = readdirSync(root, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
  return dirs.map((dir) => {
    const file = path.join(root, dir, 'concept.json');
    if (!existsSync(file)) return { dir, error: `concepts/${dir}/concept.json is missing` };
    try {
      const data = JSON.parse(readFileSync(file, 'utf8'));
      if (data === null || typeof data !== 'object' || Array.isArray(data)) throw new Error('not an object');
      return { dir, data, label: isText(data.id) ? data.id.trim() : dir };
    } catch {
      return { dir, error: `concepts/${dir}/concept.json is not valid JSON` };
    }
  });
}

function hasNoReferences(jobDir) {
  const file = path.join(jobDir, 'REFERENCES.md');
  return existsSync(file) && isFilled(parseSections(readFileSync(file, 'utf8')).get('No references'));
}

function referencesOf(data) {
  return Array.isArray(data.references) ? data.references.filter(isText) : [];
}

// The same reference written twice in one concept counts once.
const referenceCount = (data) => new Set(referencesOf(data).map(norm)).size;

function conceptProblems(jobDir, c, checkReferences) {
  const out = [];
  const { data, label } = c;
  for (const field of REQUIRED) if (!isText(get(data, field))) out.push(`${label}: ${field} is missing`);
  const wowType = get(data, 'axes.wowType');
  if (isText(wowType) && !WOW_TYPES.includes(wowType)) out.push(`${label}: unknown wowType "${wowType}" (use one of: ${WOW_TYPES.join(', ')})`);
  const motion = get(data, 'axes.motionLevel');
  if (isText(motion) && !MOTION_LEVELS.includes(motion)) out.push(`${label}: unknown motionLevel "${motion}" (use one of: ${MOTION_LEVELS.join(', ')})`);
  if (!isText(data.wow)) out.push(`${label}: wow is empty`);
  if (!existsSync(path.join(jobDir, 'concepts', c.dir, 'index.html'))) out.push(`${label}: concepts/${c.dir}/index.html is missing`);
  if (checkReferences) {
    const n = referenceCount(data);
    if (n < 2) out.push(`${label}: needs at least 2 references, has ${n}`);
  }
  return out;
}

export function checkConcepts(jobDir, opts = {}) {
  const extend = opts.extend === true;
  const fixed = Array.isArray(opts.fixedAxes) ? opts.fixedAxes : [];
  const problems = [];
  const pairs = [];
  const all = loadConcepts(jobDir);

  if (extend) {
    if (all.length !== 1) problems.push(`extend path expects exactly 1 concept, found ${all.length}`);
  } else if (all.length < 2 || all.length > 3) {
    problems.push(`expected 2 or 3 concepts, found ${all.length}`);
  }
  for (const a of fixed.filter((x) => !AXES.includes(x))) problems.push(`unknown fixed axis "${a}" (use one of: ${AXES.join(', ')})`);

  const checkReferences = !extend && !hasNoReferences(jobDir);
  const loaded = [];
  for (const c of all) {
    if (c.error) problems.push(c.error);
    else {
      problems.push(...conceptProblems(jobDir, c, checkReferences));
      loaded.push(c);
    }
  }

  if (!extend) {
    const free = AXES.filter((a) => !fixed.includes(a));
    const anyFixed = free.length < AXES.length;
    const need = anyFixed ? 2 : 4;
    const scope = anyFixed ? `${free.length} free axes` : `${AXES.length} axes`;
    for (let i = 0; i < loaded.length; i++) {
      for (let j = i + 1; j < loaded.length; j++) {
        const [x, y] = [loaded[i], loaded[j]];
        if (checkReferences) {
          const theirs = new Set(referencesOf(y.data).map(norm));
          const shared = [...new Set(referencesOf(x.data).filter((r) => theirs.has(norm(r))).map((r) => r.trim()))];
          if (shared.length > 0) problems.push(`${x.label} and ${y.label} share references: ${shared.join(', ')}`);
        }
        const differing = free.filter((a) => norm(get(x.data, `axes.${a}`)) !== norm(get(y.data, `axes.${a}`)));
        pairs.push({ a: x.label, b: y.label, differing });
        if (differing.length < need) {
          const same = free.filter((a) => !differing.includes(a));
          problems.push(`${x.label} and ${y.label} differ on ${differing.length} of ${scope}, need ${need} (same: ${same.join(', ')})`);
        }
      }
    }
  }
  return { ok: problems.length === 0, problems, pairs };
}

// ---- board ----

const escapeHtml = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

// A swatch is drawn only for a plain colour value, so a value can never pull in an outside resource.
const SAFE_COLOR = /^(?:#[0-9a-f]{3,8}|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^()]*\)|[a-z]+)$/i;

function list(items) {
  return items.length === 0 ? '' : `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;
}

function frame(c) {
  const src = `${encodeURIComponent(c.dir)}/index.html`;
  const title = escapeHtml(`${c.label}: ${c.data.name ?? ''}`);
  return [
    '<figure>',
    `  <figcaption><strong>${title}</strong><a href="${src}" target="_blank" rel="noopener">Open full size</a></figcaption>`,
    `  <iframe src="${src}" title="${title}" loading="lazy"></iframe>`,
    '</figure>',
  ].join('\n');
}

function row(c) {
  const d = c.data;
  const fonts = [['Display', get(d, 'fonts.display')], ['Body', get(d, 'fonts.body')], ['Label', get(d, 'fonts.label')]]
    .filter(([, v]) => isText(v))
    .map(([k, v]) => `${k}: ${escapeHtml(v)}`);
  const colors = ['base', 'support', 'accent'].map((role) => {
    const v = get(d, `colors.${role}`);
    const swatch = isText(v) && SAFE_COLOR.test(v.trim()) ? `<span class="swatch" style="background: ${escapeHtml(v.trim())}"></span>` : '';
    return `${swatch}${role}: ${escapeHtml(v)}`;
  });
  const patterns = Array.isArray(d.commonPatterns)
    ? d.commonPatterns.length === 0
      ? 'None found'
      : list(d.commonPatterns.map(escapeHtml))
    : 'Not scanned';
  const cells = [
    `<strong>${escapeHtml(c.label)}: ${escapeHtml(d.name)}</strong><br>${escapeHtml(d.oneLiner)}`,
    list(referencesOf(d).map(escapeHtml)) || 'None',
    isText(d.borrowed) ? escapeHtml(d.borrowed) : 'Not filled',
    isText(d.invented) ? escapeHtml(d.invented) : 'Not filled',
    `<code>${escapeHtml(get(d, 'axes.wowType'))}</code><br>${escapeHtml(d.wow)}`,
    fonts.join('<br>'),
    colors.join('<br>'),
    patterns,
  ];
  return `<tr>${cells.map((cell) => `<td>${cell}</td>`).join('')}</tr>`;
}

export function buildBoard(jobDir) {
  const concepts = loadConcepts(jobDir).filter((c) => !c.error);
  const slots = {
    title: escapeHtml(path.basename(path.resolve(jobDir))),
    frames: concepts.map(frame).join('\n'),
    rows: concepts.map(row).join('\n'),
  };
  // One pass over the template only, so a slot marker inside a concept's own text is never filled.
  const html = readFileSync(BOARD_TEMPLATE, 'utf8').replace(/\{\{(title|frames|rows)\}\}/g, (_, key) => slots[key]);
  const out = path.join(jobDir, 'concepts', 'index.html');
  writeFileSync(out, html);
  return out;
}

// ---- CLI ----

const USAGE = 'usage: node concepts-check.mjs <jobDir> [--fixed typeVoice,colorAnchor] [--extend]\n';

// fixedAxes from <jobDir>/direction.json; [] when the file does not exist.
function fixedAxesFromDirection(jobDir) {
  const file = path.join(jobDir, 'direction.json');
  if (!existsSync(file)) return { fixedAxes: [] };
  try {
    const data = JSON.parse(readFileSync(file, 'utf8'));
    const fixedAxes = data?.fixedAxes ?? [];
    if (!Array.isArray(fixedAxes)) return { problem: 'direction.json: fixedAxes must be a list of axis names' };
    return { fixedAxes };
  } catch {
    return { problem: 'direction.json is not valid JSON, so its fixedAxes cannot be read' };
  }
}

function parseArgs(argv) {
  const args = { extend: false, fixed: null, positional: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--extend') args.extend = true;
    else if (a === '--fixed') {
      if (i + 1 >= argv.length) return null;
      args.fixed = argv[++i].split(',').map((s) => s.trim()).filter(Boolean);
    } else if (a.startsWith('--')) return null;
    else args.positional.push(a);
  }
  return args.positional.length === 1 ? args : null;
}

function main(argv) {
  const args = parseArgs(argv);
  if (!args) {
    process.stderr.write(USAGE);
    return 2;
  }
  const jobDir = path.resolve(args.positional[0]);
  if (!statSync(jobDir, { throwIfNoEntry: false })?.isDirectory()) {
    process.stderr.write(`job folder not found: ${jobDir}\n`);
    return 2;
  }
  let fixedAxes = args.fixed;
  if (fixedAxes === null) {
    const r = fixedAxesFromDirection(jobDir);
    if (r.problem) {
      process.stdout.write(`${r.problem}\n`);
      return 1;
    }
    fixedAxes = r.fixedAxes;
  }
  const r = checkConcepts(jobDir, { fixedAxes, extend: args.extend });
  if (!r.ok) {
    process.stdout.write(r.problems.map((p) => `${p}\n`).join(''));
    return 1;
  }
  process.stdout.write(`${buildBoard(jobDir)}\n`);
  return 0;
}

if (isMain(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
