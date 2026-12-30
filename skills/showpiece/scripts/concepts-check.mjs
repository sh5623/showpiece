// Concepts check: are the concepts far enough apart, is the comparison (concepts/comparison.json, optional) well formed,
// and the board that shows the concepts with the comparison under them.
// Usage: node concepts-check.mjs <jobDir> [--fixed typeVoice,colorAnchor] [--extend] [--ready]
//   exit 0 pass (prints the board path), 1 problems (prints them, writes no board), 2 usage or no job folder
import { existsSync, lstatSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fingerprint, planFor } from './lib/behavior-plan.mjs';
import { fileURLToPath } from 'node:url';
import { isMain } from './lib/is-main.mjs';
import { parseSections, isFilled, stripComments } from './lib/md.mjs';
import { checkGate } from './gate.mjs';
import { MAX_BYTES, scan } from './slop-scan.mjs';
import { bridge, mixedSource, readTheme } from './lib/mix.mjs';

export const AXES = ['layout', 'typeVoice', 'colorAnchor', 'wowType', 'density', 'motionLevel'];
export const WOW_TYPES = ['product-demo', 'scroll-narrative', 'object-3d', 'type-led', 'material', 'frame-break'];
export const MOTION_LEVELS = ['M0', 'M1', 'M2', 'M3'];
// The four questions a comparison answers, in board order: [key in comparison.json, label on the board].
export const CRITERIA = [
  ['purpose', "Serves the screen's purpose"],
  ['hierarchy', 'Clearest hierarchy'],
  ['brand', 'Most this brand'],
  ['buildRisk', 'Lowest build risk'],
];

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

function referencePlan(jobDir, count) {
  const file = path.join(jobDir, 'REFERENCES.md');
  const sections = parseSections(existsSync(file) ? readFileSync(file, 'utf8') : '');
  const adopted = stripComments(sections.get('Adopted') ?? '');
  const cards = new Set([...adopted.matchAll(/^### +(.+)$/gm)].map((m) => norm(m[1])).filter(Boolean));
  const noRefs = isFilled(sections.get('No references'));
  // A documented shortage changes the minimum, never the membership or overlap checks.
  const limited = isFilled(sections.get('Limited access')) && cards.size > 0 && cards.size < 2 * count;
  const minimum = limited ? Math.floor(cards.size / count) : 2;
  return { cards, noRefs, limited, minimum };
}

function referencesOf(data) {
  return Array.isArray(data.references) ? data.references.filter(isText) : [];
}

// The same reference written twice in one concept counts once.
const referenceCount = (data) => new Set(referencesOf(data).map(norm)).size;

// concepts/comparison.json: null when the file is not there, { error } when it is not a JSON object, else { data }.
function loadComparison(jobDir) {
  const file = path.join(jobDir, 'concepts', 'comparison.json');
  if (!existsSync(file)) return null;
  try {
    const data = JSON.parse(readFileSync(file, 'utf8'));
    if (data === null || typeof data !== 'object' || Array.isArray(data)) throw new Error('not an object');
    return { data };
  } catch {
    return { error: 'concepts/comparison.json is not valid JSON' };
  }
}

// The comparison is optional, but one that is there must be whole: every question answered with its reason, a
// recommendation that names a concept, and at least one condition under which another concept would be the pick.
// A lead is one concept, a list of two or more for a tie, or null when the question cannot be judged.
function comparisonProblems(jobDir, labels) {
  const c = loadComparison(jobDir);
  if (c === null) return [];
  if (c.error) return [c.error];
  const out = [];
  const known = `use one of: ${labels.join(', ')}`;
  const isConcept = (v) => isText(v) && labels.includes(v.trim());
  const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

  for (const [key] of CRITERIA) {
    const at = `comparison.json: criteria.${key}`;
    const row = get(c.data, 'criteria.' + key);
    if (!isObject(row)) {
      out.push(`${at} is missing`);
      continue;
    }
    const { lead } = row;
    if (lead === undefined) out.push(`${at}.lead is missing (write null when the question cannot be judged)`);
    else if (Array.isArray(lead)) {
      const bad = lead.find((v) => !isConcept(v));
      if (bad !== undefined) out.push(`${at}.lead names "${bad}", which is not a concept (${known})`);
      else if (new Set(lead.map((v) => v.trim())).size < 2) out.push(`${at}.lead: a tie names at least two concepts`);
    } else if (lead !== null && !isConcept(lead)) {
      out.push(`${at}.lead names "${lead}", which is not a concept (${known}, a list of them for a tie, or null when it cannot be judged)`);
    }
    if (!isText(row.why)) out.push(`${at}.why is missing`);
  }

  const at = 'comparison.json: recommendation';
  const rec = c.data.recommendation;
  if (!isObject(rec)) return [...out, `${at} is missing`];
  if (!isConcept(rec.concept)) out.push(`${at}.concept "${rec.concept ?? ''}" is not a concept (${known})`);
  if (!isText(rec.because)) out.push(`${at}.because is missing`);
  const switchTo = Array.isArray(rec.switchTo) ? rec.switchTo : [];
  if (switchTo.length === 0) out.push(`${at}.switchTo is empty: say when another concept would be the better pick`);
  switchTo.forEach((s, i) => {
    const here = `${at}.switchTo[${i}]`;
    if (!isObject(s) || !isConcept(s.concept)) out.push(`${here}.concept "${(isObject(s) && s.concept) || ''}" is not a concept (${known})`);
    else if (isText(rec.concept) && s.concept.trim() === rec.concept.trim()) out.push(`${here}.concept is the recommended concept: name another one`);
    if (!isObject(s) || !isText(s.when)) out.push(`${here}.when is missing`);
  });
  return out;
}

function conceptProblems(jobDir, c, minReferences) {
  const out = [];
  const { data, label } = c;
  for (const field of REQUIRED) if (!isText(get(data, field))) out.push(`${label}: ${field} is missing`);
  const wowType = get(data, 'axes.wowType');
  if (isText(wowType) && !WOW_TYPES.includes(wowType)) out.push(`${label}: unknown wowType "${wowType}" (use one of: ${WOW_TYPES.join(', ')})`);
  const motion = get(data, 'axes.motionLevel');
  if (isText(motion) && !MOTION_LEVELS.includes(motion)) out.push(`${label}: unknown motionLevel "${motion}" (use one of: ${MOTION_LEVELS.join(', ')})`);
  if (!isText(data.wow)) out.push(`${label}: wow is empty`);
  if (!existsSync(path.join(jobDir, 'concepts', c.dir, 'index.html'))) out.push(`${label}: concepts/${c.dir}/index.html is missing`);
  if (minReferences) {
    const n = referenceCount(data);
    if (n < minReferences) out.push(`${label}: needs at least ${minReferences} reference${minReferences === 1 ? '' : 's'}, has ${n}`);
  }
  return out;
}

// Drafts can be incomplete. Before a board leaves the job folder, check the evidence behind its labels.
function readyProblems(jobDir, concepts, extend, plan) {
  const out = checkGate('concepts', jobDir).missing.map((item) => 'MISSING ' + item);
  try { planFor(jobDir); } catch (e) { out.push('behavior.json: ' + e.message); }
  if (!extend && !existsSync(path.join(jobDir, 'concepts', 'comparison.json'))) out.push('concepts/comparison.json is missing');
  const { cards, noRefs, limited } = plan;
  if (cards.size && noRefs) out.push('REFERENCES.md: use Adopted or No references, not both');
  if (limited && !extend) {
    const used = new Set(concepts.flatMap((c) => referencesOf(c.data).map(norm)));
    for (const card of cards) {
      if (!used.has(card)) out.push(`REFERENCES.md: adopted card "${card}" is unused. Cite it or remove it from Adopted.`);
    }
  }

  const seen = new Set();
  for (const { label, dir, data } of concepts) {
    if (data.id !== dir) out.push(`${dir}: id must match the folder name`);
    if (seen.has(norm(label))) out.push(`${label}: duplicate concept id`);
    seen.add(norm(label));
    const folder = path.join(jobDir, 'concepts', dir);
    const file = path.join(folder, 'index.html');
    const html = lstatSync(file, { throwIfNoEntry: false });
    if (!html?.isFile() || !html.size) {
      out.push(`${label}: index.html must be a non-empty regular file`);
      continue;
    }
    if (!extend && html.size > MAX_BYTES) {
      out.push(`${label}: index.html exceeds the pattern scan limit of ${MAX_BYTES} bytes`);
      continue;
    }
    const source = readFileSync(file, 'utf8');
    if (!source.trim()) out.push(`${label}: index.html must be a non-empty regular file`);
    try { readTheme(source); } catch (err) { out.push(`${label}: ${err.message}`); }
    if (extend) continue;
    for (const key of ['tradeoff.gain', 'tradeoff.cost', 'invented', 'borrowed']) {
      if (!isText(get(data, key))) out.push(`${label}: ${key} is missing`);
    }
    for (const key of ['implementationRisk.assets', 'implementationRisk.approximations', 'references']) {
      const list = get(data, key);
      if (!Array.isArray(list) || !list.every(isText)) out.push(`${label}: ${key} needs a list of names or []`);
    }
    for (const ref of referencesOf(data)) {
      if (!cards.has(norm(ref))) out.push(`${label}: "${ref}" has no card in REFERENCES.md`);
    }
    const found = new Set(scan([folder]).map((f) => f.id));
    const recorded = data.commonPatterns;
    if (!Array.isArray(recorded) || recorded.length !== found.size || ![...found].every((id) => recorded.includes(id))) {
      out.push(`${label}: set commonPatterns to the current scan result ${JSON.stringify([...found])}`);
    }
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

  const plan = referencePlan(jobDir, all.length);
  const checkReferences = !extend && !plan.noRefs;
  const loaded = [];
  for (const c of all) {
    if (c.error) problems.push(c.error);
    else {
      problems.push(...conceptProblems(jobDir, c, checkReferences ? plan.minimum : 0));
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
    // A single concept on the extend path has nothing to be compared with.
    problems.push(...comparisonProblems(jobDir, loaded.map((c) => c.label)));
  }
  if (opts.ready) problems.push(...readyProblems(jobDir, loaded, extend, plan));
  return { ok: problems.length === 0, problems, pairs };
}

// ---- board ----

const escapeHtml = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

// A colour is drawn only for a plain colour value, so a value can never pull in an outside resource.
const SAFE_COLOR = /^(?:#[0-9a-f]{3,8}|(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^()]*\)|[a-z]+)$/i;
const safeColor = (v) => (isText(v) && SAFE_COLOR.test(v.trim()) ? v.trim() : null);

const AXIS_LABELS = { layout: 'Layout', typeVoice: 'Type voice', colorAnchor: 'Color anchor', wowType: 'Move type', density: 'Density', motionLevel: 'Motion' };
const MOTION_NAMES = { M0: 'no motion', M1: 'state changes only', M2: 'one staged moment', M3: 'scroll narrative' };
// [role, label, share]: the palette strip draws base, support and accent at 6 : 3 : 1, roughly the room each takes on a page.
const COLOR_ROLES = [['base', 'Base', 6], ['support', 'Support', 3], ['accent', 'Accent', 1]];
// How "borrowed" may name a reference before the idea taken from it: "r1 — the dated left rail".
const REFERENCE_SEPARATORS = [' — ', ' – ', ': '];

// One element. Attribute values are escaped here, and null ones left out; the inner parts are HTML already.
function el(tag, attrs, ...inner) {
  const a = Object.entries(attrs)
    .filter(([, v]) => v !== null && v !== undefined)
    .map(([k, v]) => ' ' + k + '="' + escapeHtml(v) + '"')
    .join('');
  return '<' + tag + a + '>' + inner.join('') + '</' + tag + '>';
}

const para = (cls, v) => el('p', { class: cls }, escapeHtml(v));
const missing = (words) => el('p', { class: 'body empty' }, words);
const ids = (labels) => labels.map((l) => el('span', { class: 'id' }, escapeHtml(l))).join(', ');
const section = (label, ...body) => el('section', { class: 'sec', 'data-detail': label && label !== 'Trade-off' ? '' : null }, label ? el('h3', { class: 'lbl' }, label) : '', ...body);

// "Archivo 300 — names and headings" gives the font and a note on its use; text without the dash stays whole.
function nameAndNote(v) {
  const t = v.trim();
  const i = t.indexOf(' — ');
  return i < 0 ? [t, ''] : [t.slice(0, i), t.slice(i + 3).trim()];
}

// "r1 — the idea. r2 — the idea." gives one entry per reference when the text starts with a reference and names
// every reference that way. Any other text gives null and is shown whole.
function borrowedByReference(borrowed, refs) {
  if (!isText(borrowed) || refs.length === 0) return null;
  const t = borrowed.trim();
  const found = [];
  for (const ref of refs) {
    const hits = REFERENCE_SEPARATORS.map((sep) => ({ at: t.indexOf(ref + sep), len: ref.length + sep.length })).filter((h) => h.at >= 0);
    if (hits.length === 0) return null;
    found.push({ ref, ...hits.sort((x, y) => x.at - y.at)[0] });
  }
  found.sort((x, y) => x.at - y.at);
  if (found[0].at !== 0) return null;
  return found.map((f, k) => ({ ref: f.ref, text: t.slice(f.at + f.len, k + 1 < found.length ? found[k + 1].at : t.length).trim() }));
}

// Labels of the other concepts that give an axis the same value as this one.
function sharing(c, all, axis) {
  const v = get(c.data, 'axes.' + axis);
  if (!isText(v)) return [];
  return all.filter((o) => o !== c && norm(get(o.data, 'axes.' + axis)) === norm(v)).map((o) => o.label);
}

const notFilled = () => el('span', { class: 'empty' }, 'Not filled');
const textOrNotFilled = (v) => (isText(v) ? escapeHtml(v.trim()) : notFilled());

// A list that was never written is "Not filled"; an empty one is an answer and reads "None".
function listOrNone(v) {
  if (!Array.isArray(v)) return notFilled();
  const items = v.filter(isText);
  if (items.length === 0) return el('span', { class: 'none' }, 'None');
  return el('ul', { class: 'plain' }, ...items.map((s) => el('li', {}, escapeHtml(s.trim()))));
}

const pairs = (...rows) => el('dl', { class: 'kv' }, ...rows.map(([k, v]) => el('dt', {}, k) + el('dd', {}, v)));

// One concept as a column: head, preview, then ten sections in the order the template's grid rows expect.
function column(c, all, embedded) {
  const d = c.data;
  const src = encodeURIComponent(c.dir) + '/index.html';
  const title = c.label + ': ' + (d.name ?? '');

  const head = el(
    'header',
    { class: 'c-head' },
    el('span', { class: [...c.label].length > 2 ? 'c-id long' : 'c-id' }, escapeHtml(c.label)),
    el('h2', { class: 'c-name' }, escapeHtml(d.name)),
    el('button', { class: 'expand', type: 'button', 'aria-label': 'Enlarge ' + title }, 'Enlarge'),
    embedded ? el('button', { class: 'pick', type: 'button', 'data-id': c.label, 'data-move': d.axes.wowType, 'aria-haspopup': 'dialog' }, 'Pick ', ids([c.label]))
      : el('a', { class: 'open', href: src, target: '_blank', rel: 'noopener' }, 'Open full size ↗'),
  );
  const preview = el(
    'div',
    { class: 'preview' },
    el('iframe', { ...(embedded ? { srcdoc: embedded, sandbox: 'allow-scripts allow-forms' } : { src }), title, loading: 'lazy' }),
  );

  const motion = get(d, 'axes.motionLevel');
  const motionName = typeof motion === 'string' && Object.hasOwn(MOTION_NAMES, motion) ? ' · ' + MOTION_NAMES[motion] : '';
  const wow = [
    el('div', { class: 'pills' }, el('span', { class: 'pill acc' }, escapeHtml(get(d, 'axes.wowType'))), el('span', { class: 'pill' }, escapeHtml(motion) + motionName)),
    para('body', d.wow),
  ];

  const strip = el(
    'div',
    { class: 'strip', 'aria-hidden': 'true' },
    ...COLOR_ROLES.map(([role, , share]) => {
      const v = safeColor(get(d, 'colors.' + role));
      return el('span', { class: v ? null : 'unknown', style: 'flex: ' + share + (v ? '; background: ' + v : '') });
    }),
  );
  const swatches = el(
    'ul',
    { class: 'swatches' },
    ...COLOR_ROLES.map(([role, label]) => {
      const raw = get(d, 'colors.' + role);
      const v = safeColor(raw);
      return el('li', {}, el('i', v ? { style: 'background: ' + v } : { class: 'unknown' }), el('span', {}, label), el('code', {}, escapeHtml(raw)));
    }),
  );

  const fonts = ['display', 'body', 'label']
    .filter((k) => isText(get(d, 'fonts.' + k)))
    .map((k) => {
      const [name, note] = nameAndNote(get(d, 'fonts.' + k));
      return el('dt', {}, k) + el('dd', {}, el('strong', {}, escapeHtml(name)), note ? el('span', { class: 'note' }, escapeHtml(note)) : '');
    });

  const axes = AXES.map((a) => {
    const same = sharing(c, all, a);
    const tag = same.length > 0 ? ' ' + el('span', { class: 'same-tag' }, 'same as ' + ids(same)) : '';
    return el('dt', {}, AXIS_LABELS[a]) + el('dd', { class: same.length > 0 ? 'same' : null }, escapeHtml(get(d, 'axes.' + a)) + tag);
  });

  const refs = [...new Set(referencesOf(d).map((r) => r.trim()))];
  const split = borrowedByReference(d.borrowed, refs);
  const borrowed = split
    ? [el('ul', { class: 'refs' }, ...split.map((s) => el('li', {}, el('span', { class: 'ref' }, escapeHtml(s.ref)), el('span', {}, escapeHtml(s.text)))))]
    : [
        refs.length > 0 ? el('div', { class: 'pills' }, ...refs.map((r) => el('span', { class: 'ref' }, escapeHtml(r)))) : missing('No starting references'),
        isText(d.borrowed) ? para('body', d.borrowed) : missing('Not filled'),
      ];

  const patterns = !Array.isArray(d.commonPatterns)
    ? missing('Not scanned')
    : d.commonPatterns.length === 0
      ? el('p', { class: 'pat-none' }, 'None found')
      : el('div', { class: 'pills' }, ...d.commonPatterns.map((p) => el('span', { class: 'pill pat' }, escapeHtml(p))));

  return el(
    'article',
    { class: 'concept', 'aria-label': title },
    head,
    preview,
    section('', para('one', d.oneLiner)),
    section('Trade-off', pairs(['Gains', textOrNotFilled(get(d, 'tradeoff.gain'))], ['Gives up', textOrNotFilled(get(d, 'tradeoff.cost'))])),
    section('Signature move', ...wow),
    section('Color', strip, swatches),
    section('Type', el('dl', { class: 'kv' }, ...fonts)),
    section('Six axes', el('dl', { class: 'kv' }, ...axes)),
    section('What is new', isText(d.invented) ? para('body', d.invented) : missing('Not filled')),
    section('Borrowed from', ...borrowed),
    section(
      'Build risk',
      pairs(['Assets needed', listOrNone(get(d, 'implementationRisk.assets'))], ['Approximated', listOrNone(get(d, 'implementationRisk.approximations'))]),
    ),
    section('Common patterns', patterns),
  );
}

// "Axes that differ · a–b 5/6 · …" for every pair, over all six axes; nothing for a single concept.
function distances(concepts) {
  const parts = [];
  for (let i = 0; i < concepts.length; i++) {
    for (let j = i + 1; j < concepts.length; j++) {
      const [x, y] = [concepts[i], concepts[j]];
      const n = AXES.filter((a) => norm(get(x.data, 'axes.' + a)) !== norm(get(y.data, 'axes.' + a))).length;
      parts.push(ids([x.label]) + '–' + ids([y.label]) + ' ' + n + '/' + AXES.length);
    }
  }
  return parts.length > 0 ? el('p', { class: 'meta' }, 'Axes that differ · ' + parts.join(' · ')) : '';
}

// Who leads one question: a concept, several that are level, or nobody when it cannot be judged.
function leadCell(lead) {
  if (Array.isArray(lead)) return el('span', { class: 'tie' }, 'Equal') + ids(lead.filter(isText).map((s) => s.trim()));
  return isText(lead) ? ids([lead.trim()]) : el('span', { class: 'empty' }, 'Undecided');
}

// The comparison under the columns: one row per question, then the recommendation and when it would change.
// Leads are shown as written and never counted. Nothing for a single concept, which has nothing to be compared with.
function comparisonBlock(jobDir, concepts) {
  if (concepts.length < 2) return '';
  const attrs = { class: 'compare', id: 'comparison', 'aria-label': 'Comparison', style: '--n: ' + concepts.length };
  const title = el('h2', { class: 'cmp-title' }, 'Comparison');
  const c = loadComparison(jobDir);
  if (c === null || c.error) return el('section', attrs, title, missing('Not compared'));
  const rows = CRITERIA.map(([key, label]) => {
    const row = get(c.data, 'criteria.' + key) ?? {};
    return el('tr', {}, el('th', { scope: 'row' }, escapeHtml(label)), el('td', { class: 'who' }, leadCell(row.lead)), el('td', {}, isText(row.why) ? escapeHtml(row.why) : notFilled()));
  });
  const rec = c.data.recommendation ?? {};
  const picked = concepts.find((x) => isText(rec.concept) && x.label === rec.concept.trim());
  const switches = (Array.isArray(rec.switchTo) ? rec.switchTo : [])
    .filter((s) => s !== null && typeof s === 'object' && isText(s.concept) && isText(s.when))
    .map((s) => el('li', {}, 'Pick ' + ids([s.concept.trim()]) + ' instead when ' + escapeHtml(s.when.trim())));
  return el(
    'section',
    attrs,
    el(
      'div',
      { class: 'rec' },
      el('h2', { class: 'lbl' }, 'Recommendation'),
      el('p', { class: 'rec-pick' }, isText(rec.concept) ? ids([rec.concept.trim()]) + (picked ? ' ' + escapeHtml(picked.data.name) : '') : notFilled()),
      isText(rec.because) ? para('body', rec.because) : missing('Not filled'),
      switches.length > 0 ? el('ul', { class: 'switch' }, ...switches) : '',
    ),
    title,
    el('p', { class: 'lead' }, 'The recommendation follows the priority in the brief. Each row answers a different question.'),
    el(
      'table',
      { class: 'cmp' },
      el('thead', {}, el('tr', {}, ...['Question', 'Leads', 'Why'].map((h) => el('th', { scope: 'col' }, h)))),
      el('tbody', {}, ...rows),
    ),
  );
}

// A srcdoc frame inherits the board URL. Keep #fragment links inside the concept instead.
function embedConcept(html, prelude) {
  // Let local submit handlers run while preventing native form posts outside the preview.
  const base = `<!--sp-frame-start--><base href="about:srcdoc"><meta http-equiv="Content-Security-Policy" content="form-action 'none'">${prelude}<!--sp-frame-end-->`;
  const head = /<head(?:\s[^>]*)?>/i;
  if (head.test(html)) return html.replace(head, (tag) => tag + base);
  return html.replace(/^(?:\s*<!doctype[^>]*>)?(?:\s*<html(?:\s[^>]*)?>)?/i, (start) => start + base);
}

export function boardInputs(jobDir, ready = true, fixedAxes) {
  const concepts = loadConcepts(jobDir).filter((c) => !c.error);
  // HTML attribute parsing normalizes line endings in srcdoc. Use the same bytes for mix.mjs.
  const sources = ready ? concepts.map((c) =>
    readFileSync(path.join(jobDir, 'concepts', c.dir, 'index.html'), 'utf8').replace(/\r\n?/g, '\n')) : [];
  const presets = sources.map(readTheme);
  const direction = fixedAxesFromDirection(jobDir);
  if (direction.problem && fixedAxes === undefined) throw new Error(direction.problem);
  const fixed = fixedAxes ?? direction.fixedAxes;
  if (!Array.isArray(fixed) || !fixed.every((axis) => AXES.includes(axis))) throw new Error('Invalid fixed axes');
  const behavior = ready ? planFor(jobDir) : null;
  const revision = fingerprint(JSON.stringify([concepts, sources, fixed, direction, behavior, loadComparison(jobDir)]));
  return { concepts, sources, presets, fixed, revision, behavior };
}

export function buildBoard(jobDir, { ready = false, fixedAxes } = {}) {
  const { concepts, sources, presets, fixed, revision, behavior } = boardInputs(jobDir, ready, fixedAxes);
  const prelude = bridge(presets);
  const brief = path.join(jobDir, 'BRIEF.md');
  const heading = existsSync(brief) && readFileSync(brief, 'utf8').match(/^# +(.+)$/m)?.[1].trim();
  const slots = {
    title: escapeHtml(heading && heading !== 'Brief' ? heading : path.basename(path.resolve(jobDir))),
    count: String(Math.max(1, concepts.length)),
    mode: ready ? 'ready' : 'draft',
    jump: concepts.length > 1 ? el('a', { href: '#comparison', class: 'jump' }, 'Comparison ↓') : '',
    meta: distances(concepts),
    concepts: concepts.map((c, i) => column(c, concepts, ready && embedConcept(sources[i], prelude))).join('\n'),
    presets: JSON.stringify(presets).replace(/</g, '\\u003c'),
    mixedSource: mixedSource.toString(),
    revision,
    behaviors: behavior ? behavior.scenarios.map(({ name }) => el('li', {}, escapeHtml(name))).join('') : '',
    axes: JSON.stringify(fixed).replace(/</g, '\\u003c'),
    lockType: String(fixed.includes('typeVoice')),
    lockPalette: String(fixed.includes('colorAnchor')),
    comparison: comparisonBlock(jobDir, concepts),
  };
  // One pass over the template only, so a slot marker inside a concept's own text is never filled.
  const html = readFileSync(BOARD_TEMPLATE, 'utf8').replace(/\{\{(\w+)\}\}/g, (slot, key) => Object.hasOwn(slots, key) ? slots[key] : slot);
  const out = path.join(jobDir, 'concepts', 'index.html');
  writeFileSync(out, html);
  return out;
}

// ---- CLI ----

const USAGE = 'usage: node concepts-check.mjs <jobDir> [--fixed typeVoice,colorAnchor] [--extend] [--ready]\n';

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
  const args = { extend: false, ready: false, fixed: null, positional: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--extend') args.extend = true;
    else if (a === '--ready') args.ready = true;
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
  const r = checkConcepts(jobDir, { fixedAxes, extend: args.extend, ready: args.ready });
  if (!r.ok) {
    process.stdout.write(r.problems.map((p) => `${p}\n`).join(''));
    return 1;
  }
  process.stdout.write(`${buildBoard(jobDir, { ready: args.ready, fixedAxes })}\n`);
  return 0;
}

if (isMain(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
