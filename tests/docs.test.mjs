import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BRIEF_HEADINGS } from '../skills/showpiece/scripts/gate.mjs';
import { AXES, CRITERIA, MOTION_LEVELS, WOW_TYPES } from '../skills/showpiece/scripts/concepts-check.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKILL_DIR = path.join(ROOT, 'skills', 'showpiece');
const STAGES = ['brief', 'scout', 'concepts', 'build', 'review'];
const NEXT_STAGE = { brief: 'scout', scout: 'concepts', concepts: 'build', build: 'review' };
const AGENT_TERMS = ['AskUserQuestion', 'TodoWrite', 'mcp__', 'subagent_type', 'WebFetch', 'WebSearch', 'NotebookEdit'];

const toPosix = (p) => p.split(path.sep).join('/');

// Repo-relative path -> file text.
const read = (rel) => readFileSync(path.join(ROOT, rel), 'utf8');

// Stage name -> text of skills/showpiece/stages/<name>.md.
const stageDoc = (name) => read(`skills/showpiece/stages/${name}.md`);

// Drops fenced code blocks; stripCode also drops inline code spans, so examples shown as code are not read as links.
const stripFences = (md) => md.replace(/^[ \t]*(```|~~~)[^\n]*\n[\s\S]*?^[ \t]*\1[^\n]*$/gm, '');
const stripCode = (md) => stripFences(md).replace(/`[^`\n]*`/g, '');

// "## " headings in order, outside fenced code.
const headings = (md) => [...stripFences(md).matchAll(/^## +(.+?)\s*$/gm)].map((m) => m[1]);

// Link targets (path part, no #anchor) of the markdown links in a repo-relative file.
// Links with a scheme (https:, mailto:) and pure #anchors are left out.
function relativeLinks(rel) {
  const text = stripCode(read(rel));
  const raw = [
    ...[...text.matchAll(/\[[^\]]*\]\(\s*(<[^>]*>|[^)\s]+)(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)/g)].map((m) => m[1]),
    ...[...text.matchAll(/^ {0,3}\[[^\]]+\]:\s*(<[^>]*>|\S+)/gm)].map((m) => m[1]),
  ];
  const out = [];
  for (let target of raw) {
    if (target.startsWith('<')) target = target.slice(1, -1);
    if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('#')) continue;
    target = target.split('#')[0];
    if (target) out.push(target);
  }
  return out;
}

// Repo-relative paths of every .md file under skills/showpiece/.
function skillMarkdownFiles() {
  const out = [];
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith('.md')) out.push(toPosix(path.relative(ROOT, p)));
    }
  };
  walk(SKILL_DIR);
  return out.sort();
}

function decode(target) {
  try {
    return decodeURIComponent(target);
  } catch {
    return target;
  }
}

function brokenLinks(files = skillMarkdownFiles()) {
  const broken = [];
  for (const rel of files) {
    for (const target of relativeLinks(rel)) {
      if (!existsSync(path.resolve(ROOT, path.dirname(rel), decode(target)))) broken.push(`${rel} -> ${target}`);
    }
  }
  return broken;
}

function agentSpecificTerms() {
  const hits = [];
  for (const rel of skillMarkdownFiles()) {
    if (rel.startsWith('skills/showpiece/references/agents/')) continue;
    const text = read(rel);
    for (const term of AGENT_TERMS) if (text.includes(term)) hits.push(`${rel}: ${term}`);
  }
  return hits;
}

// Code spans that name a stage file or a library guide which now exists, read from the file's own folder or from the
// skill folder. Such pointers must become real links once the file is there.
function codeSpanStagePointers() {
  const guides = readdirSync(path.join(SKILL_DIR, 'library')).filter((n) => n.endsWith('.md')).map((n) => n.slice(0, -3));
  const re = new RegExp(`\`((?:\\.\\.\\/)*(?:(?:stages\\/)?(?:brief|scout|concepts|build|review)|(?:library\\/)?(?:${guides.join('|')}))\\.md)\``, 'g');
  const hits = [];
  for (const rel of skillMarkdownFiles()) {
    for (const m of stripFences(read(rel)).matchAll(re)) {
      const name = m[1].replace(/^(?:\.\.\/)+/, '');
      const candidates = [path.join(ROOT, path.dirname(rel), m[1]), path.join(SKILL_DIR, name), path.join(SKILL_DIR, 'library', name)];
      if (candidates.some((p) => existsSync(p))) hits.push(`${rel}: ${m[1]}`);
    }
  }
  return hits;
}

// Code spans that name a library data file which now exists. Like stage files, these pointers must be real links.
function codeSpanLibraryDataPointers() {
  const hits = [];
  for (const rel of skillMarkdownFiles()) {
    for (const m of stripFences(read(rel)).matchAll(/`((?:\.\.\/)?(?:library\/)?(moods|type-atlas)\.json)`/g)) {
      if (existsSync(path.join(SKILL_DIR, 'library', `${m[2]}.json`))) hits.push(`${rel}: ${m[1]}`);
    }
  }
  return hits;
}

test('every relative link in skills/showpiece/**/*.md resolves to a file', () => {
  assert.deepEqual(brokenLinks(), []);
});

test('SKILL.md names the five paths and all five stage files', () => {
  const t = read('skills/showpiece/SKILL.md');
  for (const p of ['New screen', 'Extend', 'Existing design', 'Review only', 'Fast']) assert.ok(t.includes(p), p);
  for (const s of STAGES) assert.ok(t.includes(`stages/${s}.md`), s);
});

test('SKILL.md states the non-negotiables', () => {
  const t = read('skills/showpiece/SKILL.md');
  assert.match(t, /never build before the user has picked a concept/i);
  assert.match(t, /scripts\/gate\.mjs/);
});

test('SKILL.md stays under 200 lines', () => {
  assert.ok(read('skills/showpiece/SKILL.md').split('\n').length < 200);
});

test('brief.md caps the interview and lists every required BRIEF heading', () => {
  const t = stageDoc('brief');
  assert.match(t, /at most 5 questions/i);
  assert.match(t, /at most 3 rounds/i);
  for (const h of BRIEF_HEADINGS) assert.ok(t.includes(h), h);
});

test('each stage doc opens with its gate section and ends with Hand off naming the next stage file', () => {
  const present = STAGES.filter((s) => existsSync(path.join(SKILL_DIR, 'stages', `${s}.md`)));
  assert.ok(present.includes('brief'));
  for (const name of present) {
    const t = stageDoc(name);
    const hs = headings(t);
    assert.equal(hs[0], name === 'brief' ? 'Before you ask' : 'Gate', `${name}.md first section`);
    assert.equal(hs.at(-1), 'Hand off', `${name}.md last section`);
    const next = NEXT_STAGE[name];
    if (next) assert.ok(t.slice(t.lastIndexOf('\n## Hand off')).includes(`${next}.md`), `${name}.md Hand off names ${next}.md`);
  }
});

test('a stage file or library guide named in a code span is a real link once that file exists', () => {
  assert.deepEqual(codeSpanStagePointers(), []);
});

test('a library data file named in a code span is a real link once that file exists', () => {
  assert.deepEqual(codeSpanLibraryDataPointers(), []);
});

test('skill docs name no agent-specific tools', () => {
  assert.deepEqual(agentSpecificTerms(), []);
});

test('concepts.md never tells the agent to read slop-catalog', () => {
  assert.ok(!read('skills/showpiece/stages/concepts.md').includes('slop-catalog'));
});

test('concepts.md names the values and commands the concepts check expects', () => {
  const t = stageDoc('concepts');
  for (const v of [...AXES, ...WOW_TYPES, ...MOTION_LEVELS]) assert.ok(t.includes('`' + v + '`'), v);
  for (const s of ['concepts-check.mjs', '--extend', 'slop-scan.mjs', 'commonPatterns', 'acceptedPatterns', 'fixedAxes', 'chosen/', '`borrowed`', '`invented`']) assert.ok(t.includes(s), s);
  // The scan runs on each concept folder, never on concepts/ itself, which also holds the generated board.
  assert.ok(t.includes('slop-scan.mjs "<job dir>/concepts/<id>/" --json'));
  assert.ok(!t.includes('<job dir>/concepts/" --json') && !t.includes('<job dir>/concepts/ --json'));
});

test('concepts.md scans a redrawn mix in chosen/ and takes acceptedPatterns from it', () => {
  const t = stageDoc('concepts');
  assert.ok(t.includes('slop-scan.mjs "<job dir>/chosen/" --json'));
  assert.match(t, /commonPatterns` in `chosen\/concept\.json`/);
});

test('concepts.md tells how to choose type from the atlas', () => {
  const t = stageDoc('concepts');
  for (const s of ['pick-type.mjs', '--script hangul', '](../library/type-atlas.json)', '](../library/moods.json)', 'Mood words', 'Languages', '`fonts`', 'DIRECTION.md']) assert.ok(t.includes(s), s);
  assert.match(t, /paid font/i);
  assert.match(t, /letter-spacing/i);
});

test('scout.md starts with its gate and covers the three source tiers and the card fields', () => {
  const t = read('skills/showpiece/stages/scout.md');
  assert.match(t, /gate\.mjs scout/);
  for (const s of ['User-provided','Live sites','No references']) assert.ok(t.includes(s));
  for (const f of ['Signature','Structure','Type','Color','Motion','In our product']) assert.ok(t.includes(f));
  assert.match(t, /never use a reference you have not opened/i);
});

test('scout.md decides what to look for before it looks, and caps the site list at two', () => {
  const t = read('skills/showpiece/stages/scout.md');
  const hs = headings(t);
  assert.ok(hs.indexOf('Decide what to look for') > 0 && hs.indexOf('Decide what to look for') < hs.indexOf('Where to look'), 'needs come before sources');
  const tiers = ['**User-provided.**', '**Site list.**', '**Live sites.**', '**No references.**'].map((s) => t.indexOf(s));
  assert.ok(tiers.every((i) => i > 0) && tiers.every((i, n) => n === 0 || i > tiers[n - 1]), 'tier order');
  for (const s of ['](../library/reference-sites.md)', '`Looking for`', 'at most two', 'adopt none', '`From: site list`']) assert.ok(t.includes(s), s);
  for (const f of ['From', 'Principle']) assert.ok(scoutCardFields().includes(f), f);
});

test('reference-sites.md cards carry every field, with the vocabulary the concepts check uses', () => {
  const t = read('skills/showpiece/library/reference-sites.md');
  const cards = h3Entries(t.slice(t.indexOf('\n## Cards\n'), t.indexOf('\n## Adding a site\n')));
  assert.ok(cards.length >= 8, 'cards found');
  const coverage = new Map(tableRows(t, 'Coverage').map((row) => row.split('|').map((c) => c.trim())).map((c) => [c[1], Number(c[2])]));
  const perField = new Map();
  for (const { name, text } of cards) {
    const field = (label) => text.match(new RegExp('^- ' + label + ': (.+)$', 'm'))?.[1];
    for (const f of ['URL', 'Field', 'Screen', 'Principle', 'Device', 'Best for', 'Avoid when', 'Signature type', 'Motion', 'Access', 'Checked']) assert.ok(field(f), `${name}: ${f}`);
    assert.match(field('URL'), /^https:\/\/\S+$/, name);
    assert.ok(WOW_TYPES.some((w) => field('Signature type') === '`' + w + '`'), `${name}: signature type`);
    assert.ok(MOTION_LEVELS.includes(field('Motion').slice(0, 2)), `${name}: motion`);
    assert.match(field('Checked'), /^\d{4}-\d{2}-\d{2}$/, name);
    assert.ok(coverage.has(field('Field')), `${name}: field is a Coverage row`);
    perField.set(field('Field'), (perField.get(field('Field')) ?? 0) + 1);
  }
  for (const [name, count] of coverage) assert.equal(perField.get(name) ?? 0, count, `Coverage count of ${name}`);
  const index = tableRows(t, 'Index').map((row) => row.split(/(?<!\\)\|/).map((c) => c.trim()));
  assert.deepEqual(index.map((c) => c[2]), cards.map((c) => c.name), 'Index lists every card, in card order');
  for (const c of index) assert.ok(c[1].length > 0 && coverage.has(c[3]), `Index row of ${c[2]}`);
  for (const s of ['At most two', 'none is fine', 'Open it again', 'not a style catalogue']) assert.ok(t.includes(s), s);
});

test('reference-sources.md lists access for every source and includes the owner-added ones', () => {
  const t = read('skills/showpiece/library/reference-sources.md');
  for (const s of ['httpster','Really Good Emails','Savee','Siteinspire','Minimal Gallery']) assert.ok(t.includes(s));
  assert.match(t, /Verified on \d{4}-\d{2}-\d{2}/);
});

// True for a YYYY-MM-DD string that names a real calendar day.
const isRealDate = (s) => {
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};

// Problems in the "Sources" table of reference-sources.md, one line each; empty when every row is well formed.
// A row has five cells, a [Name](https://...) link first, a "Readable without login" sentence, and a "Checked" cell of
// "Verified on <date>" or "Access not confirmed on <date>" (an optional "(...)" note after the date). "Not confirmed"
// in the Readable cell and "Access not confirmed" in Checked go together.
function sourceRowProblems(md) {
  const rows = tableRows(md, 'Sources');
  if (rows.length === 0) return ['no rows in the Sources table'];
  const out = [];
  for (const row of rows) {
    const cells = row.split(/(?<!\\)\|/).slice(1, -1).map((c) => c.trim());
    const name = cells[0] || row;
    if (cells.length !== 5) {
      out.push(`${name}: ${cells.length} columns, not 5`);
      continue;
    }
    const [link, , , readable, checked] = cells;
    if (!/^\[[^\]]+\]\(https:\/\/[^\s)]+\)$/.test(link)) out.push(`${name}: first cell is not a [Name](https://...) link`);
    if (!/\S.*\.$/.test(readable)) out.push(`${name}: Readable without login is empty or not a sentence`);
    const m = checked.match(/^(Verified on|Access not confirmed on) (\d{4}-\d{2}-\d{2})(?: \([^)]+\))?$/);
    if (!m || !isRealDate(m[2])) out.push(`${name}: Checked is not "Verified on <date>" or "Access not confirmed on <date>"`);
    else if (readable.startsWith('Not confirmed') !== (m[1] === 'Access not confirmed on')) out.push(`${name}: Readable and Checked disagree on whether access was confirmed`);
  }
  return out;
}

test('every reference-sources.md row has five cells, a link, a Readable answer and a dated Checked cell', () => {
  assert.deepEqual(sourceRowProblems(read('skills/showpiece/library/reference-sources.md')), []);
});

// A Sources table with one well-formed row, written here so the broken copies below do not depend on the real file's wording or dates.
const SAMPLE_SOURCES = [
  '## Sources',
  '',
  '| Source | What it is | Look here when | Readable without login | Checked |',
  '|---|---|---|---|---|',
  '| [Sample Gallery](https://gallery.example) | A sample gallery. | Any brief. | Yes. | Verified on 2026-01-15 |',
  '',
].join('\n');

test('the reference-sources.md row check fails on broken copies', () => {
  const row = SAMPLE_SOURCES.split('\n').find((l) => l.startsWith('| [Sample Gallery]'));
  assert.deepEqual(sourceRowProblems(SAMPLE_SOURCES), [], 'the sample itself is well formed');
  const cells = row.split('|');
  const broken = {
    'a cell dropped': row.replace(' A sample gallery. |', ''),
    'a plain name, no link': row.replace('[Sample Gallery](https://gallery.example)', 'Sample Gallery'),
    'an http link': row.replace('(https://gallery.example)', '(http://gallery.example)'),
    'an empty Readable cell': [...cells.slice(0, 4), '  ', ...cells.slice(5)].join('|'),
    'Readable says not confirmed, Checked says verified': row.replace('| Yes. |', '| Not confirmed. |'),
    'no date in Checked': row.replace('Verified on 2026-01-15', 'Verified recently'),
    'a short date in Checked': row.replace('Verified on 2026-01-15', 'Verified on 2026-01-5'),
    'an impossible date in Checked': row.replace('Verified on 2026-01-15', 'Verified on 2026-13-40'),
  };
  for (const [what, bad] of Object.entries(broken)) {
    assert.notEqual(bad, row, `${what}: the copy changed`);
    assert.ok(sourceRowProblems(SAMPLE_SOURCES.replace(row, bad)).length > 0, what);
  }
  assert.deepEqual(
    sourceRowProblems(SAMPLE_SOURCES.replace('| Yes. | Verified on 2026-01-15 |', '| Not confirmed. | Access not confirmed on 2026-01-15 |')),
    [],
    'not confirmed on both sides',
  );
  assert.ok(sourceRowProblems(SAMPLE_SOURCES.replace(/^## Sources\n/m, '## Sauces\n')).length > 0, 'a missing Sources table');
});

const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

// Problems with the counts written in the prose above the Coverage table of reference-sites.md; empty when they match.
// Only a number (digits or a word up to twelve) followed by "card" or "cards" is read. "<n> cards for <words>" must equal the
// count of the one Coverage row whose name holds <words>; "<n> cards" with no "for" must equal the number of cards.
function coverageIntroProblems(md) {
  const cardCount = h3Entries(md.slice(md.indexOf('\n## Cards\n'), md.indexOf('\n## Adding a site\n'))).length;
  const rows = tableRows(md, 'Coverage').map((row) => row.split('|').map((c) => c.trim())).map((c) => [c[1], Number(c[2])]);
  const section = stripFences(md).split(/^(?=## )/m).find((c) => c.startsWith('## Coverage\n')) ?? '';
  const intro = section.slice(section.indexOf('\n') + 1).split(/^\|/m)[0].replace(/\s+/g, ' ');
  const re = new RegExp(`\\b(\\d+|${NUMBER_WORDS.join('|')}) cards?\\b(?: for ([a-z ]+?)(?=[.,;:]| and | or |$))?`, 'gi');
  const out = [];
  for (const m of intro.matchAll(re)) {
    const n = /^\d+$/.test(m[1]) ? Number(m[1]) : NUMBER_WORDS.indexOf(m[1].toLowerCase());
    if (!m[2]) {
      if (n !== cardCount) out.push(`intro says "${m[0]}", the list has ${cardCount} cards`);
      continue;
    }
    const hits = rows.filter(([name]) => name.toLowerCase().includes(m[2].toLowerCase()));
    if (hits.length !== 1) out.push(`intro "${m[0]}" does not name exactly one Coverage row`);
    else if (hits[0][1] !== n) out.push(`intro says "${m[0]}", the ${hits[0][0]} row says ${hits[0][1]}`);
  }
  return out;
}

test('the counts in the reference-sites.md Coverage intro match the table and the cards', () => {
  assert.deepEqual(coverageIntroProblems(read('skills/showpiece/library/reference-sites.md')), []);
});

test('the Coverage intro check fails on wrong counts and passes prose without counts', () => {
  const t = read('skills/showpiece/library/reference-sites.md');
  const intro = t.slice(t.indexOf('## Coverage\n') + '## Coverage\n'.length, t.indexOf('\n| Field | Cards | Aim |'));
  assert.ok(intro.trim().length > 0, 'Coverage intro found');
  const cards = h3Entries(t.slice(t.indexOf('\n## Cards\n'), t.indexOf('\n## Adding a site\n'))).length;
  const withIntro = (s) => t.replace(intro, `\n${s}\n`);
  const dash = tableRows(t, 'Coverage').map((r) => r.split('|').map((c) => c.trim())).find((c) => c[1] === 'Dashboards and productivity tools');
  const wrong = Number(dash[2]) + 1;
  assert.ok(coverageIntroProblems(withIntro(`It has ${wrong} cards for productivity tools.`)).length > 0, 'wrong row count in digits');
  assert.ok(coverageIntroProblems(withIntro(`It has ${NUMBER_WORDS[wrong]} cards for productivity tools.`)).length > 0, 'wrong row count in words');
  assert.ok(coverageIntroProblems(withIntro(`The list has ${cards + 1} cards.`)).length > 0, 'wrong total');
  assert.ok(coverageIntroProblems(withIntro('It has 2 cards for spaceships.')).length > 0, 'a row that does not exist');
  assert.deepEqual(coverageIntroProblems(withIntro(`The list has ${cards} cards, ${dash[2]} cards for productivity tools.`)), [], 'right counts');
  assert.deepEqual(coverageIntroProblems(withIntro('The list leans toward landing pages. Look at the table below.')), [], 'no counts at all');
});

test('asset-sources.md lists Lummi and Melius with cautions', () => {
  const t = read('skills/showpiece/library/asset-sources.md');
  for (const s of ['Lummi','Melius','AI-generated','user approval']) assert.ok(t.includes(s));
});

// First-column names of the card table in scout.md ("| Field | Write | Do not write |").
function scoutCardFields() {
  const m = read('skills/showpiece/stages/scout.md').match(/^\| Field \| Write \| Do not write \|\n\|[-|]+\|\n((?:\|.*\|\n?)+)/m);
  return m ? [...m[1].matchAll(/^\| ([^|]+?) \|/gm)].map((x) => x[1]) : [];
}

test('REFERENCES template hint names the card fields scout.md uses', () => {
  const fields = scoutCardFields();
  assert.ok(fields.includes('In our product'), 'scout.md card table found');
  const t = read('skills/showpiece/templates/REFERENCES.md');
  for (const f of fields) assert.ok(t.includes(f), f);
  assert.doesNotMatch(t, /install method/i);
});

test('build.md starts with its gate, builds the signature move first, and never points at slop-catalog', () => {
  const t = read('skills/showpiece/stages/build.md');
  assert.match(t, /gate\.mjs build/);
  assert.match(t, /signature move first/i);
  assert.ok(!t.includes('slop-catalog'));
  for (const s of ['ASSET-ORDER','Required states','license']) assert.ok(t.includes(s));
});

test('wow-types.md defines the six types with assets needed', () => {
  const t = read('skills/showpiece/library/wow-types.md');
  for (const id of ['product-demo','scroll-narrative','object-3d','type-led','material','frame-break']) assert.ok(t.includes(id));
});

test('motion-ux.md defines M0–M3, the budget numbers and the UX principles', () => {
  const t = read('skills/showpiece/library/motion-ux.md');
  for (const s of ['M0','M1','M2','M3','400ms','150–250ms','prefers-reduced-motion']) assert.ok(t.includes(s));
});

test('color.md states mood-first, three roles, 60-30-10 with reason-if-different, OKLCH', () => {
  const t = read('skills/showpiece/library/color.md');
  assert.match(t, /mood first/i);
  for (const role of ['base', 'support', 'accent']) assert.match(t, new RegExp('\\b' + role + '\\b', 'i'), role);
  assert.ok(t.includes('60-30-10'));
  assert.match(t, /write (down )?the reason/i);
  assert.ok(t.includes('OKLCH'));
  // The mood vocabulary is shared with the type atlas.
  assert.match(t, /\]\(moods\.json\)/);
});

test('resources.md grades every listed library and bundles no code', () => {
  const t = read('skills/showpiece/library/resources.md');
  for (const s of ['React Bits','Magic UI','Motion Primitives','Aceternity','GSAP','Lenis']) assert.ok(t.includes(s));
  assert.match(t, /Verified on \d{4}-\d{2}-\d{2}/);
  assert.ok(!/```(jsx|tsx)/.test(t));
});

test('icons.md keeps one set per screen and dates every license', () => {
  const t = read('skills/showpiece/library/icons.md');
  assert.match(t, /one set per screen/i);
  for (const s of ['Lucide', 'Phosphor', 'Tabler', 'Heroicons', 'Iconoir']) assert.ok(t.includes(s), s);
  assert.match(t, /Verified on \d{4}-\d{2}-\d{2}/);
});

test('ASSET-ORDER template asks for every order field and build.md says where assets come from', () => {
  const t = read('skills/showpiece/templates/ASSET-ORDER.md');
  for (const f of ['Scene', 'Size, ratio and format', 'Count', 'Color and mood', 'Where to get it']) assert.ok(t.includes(f), f);
  assert.ok(read('skills/showpiece/stages/build.md').includes('asset-sources.md'));
});

const UNVERIFIED = 'license not verified — check before use';

// True when a license entry names its grade and the date its license was read, or says plainly it was not verified.
const hasLicenseStamp = (text) =>
  text.includes(UNVERIFIED) || (/Grade: (free|conditional|check-each|paid)\b/.test(text) && /Verified on \d{4}-\d{2}-\d{2}/.test(text));

// "### " entries of a markdown file, each with its name and its text up to the next "##" or "###" heading.
const h3Entries = (md) =>
  stripFences(md)
    .split(/^(?=#{2,3} )/m)
    .filter((c) => c.startsWith('### '))
    .map((c) => ({ name: c.slice(4, c.indexOf('\n')).trim(), text: c }));

// Body rows of the table in the "## <heading>" section.
const tableRows = (md, heading) => {
  const section = stripFences(md).split(/^(?=## )/m).find((c) => c.startsWith(`## ${heading}\n`)) ?? '';
  return section.split('\n').filter((l) => l.startsWith('|')).slice(2);
};

test('every resources.md entry carries a license grade and a verified date, or says it is not verified', () => {
  const t = read('skills/showpiece/library/resources.md');
  const entries = h3Entries(t);
  assert.ok(entries.length >= 14, 'entries found');
  for (const e of entries) assert.ok(hasLicenseStamp(e.text), e.name);
  assert.ok(entries.find((e) => e.name === 'Rive').text.includes(UNVERIFIED), 'Rive editor');
  assert.match(t, new RegExp('Utopia[^\\n]*' + UNVERIFIED));
});

test('every icon set and color tool row carries a license grade and a verified date, or says it is not verified', () => {
  const sets = tableRows(read('skills/showpiece/library/icons.md'), 'Sets');
  assert.ok(sets.length >= 8, 'icon rows found');
  for (const row of sets) assert.ok(hasLicenseStamp(row), row.split('|')[1]);
  const tools = tableRows(read('skills/showpiece/library/color.md'), 'Tools');
  assert.ok(tools.length >= 4, 'color tool rows found');
  for (const row of tools) assert.ok(hasLicenseStamp(row), row.split('|')[1]);
});

test('pass-check.md has 12 numbered questions and the three answers', () => {
  const t = read('skills/showpiece/library/pass-check.md');
  assert.equal((t.match(/^\d+\. /gm) || []).length, 12);
  for (const a of ['Yes','No','N/A']) assert.ok(t.includes(a));
  assert.match(t, /questions 1[–-]3 apply to the primary screen only/i);
});

test('review.md runs the four checks in order and caps rounds at 3', () => {
  const t = read('skills/showpiece/stages/review.md');
  assert.match(t, /gate\.mjs review/);
  const order = ['measure.mjs','slop-scan.mjs','pass-check.md','chosen/'].map(s => t.indexOf(s));
  assert.ok(order.every((v, i) => v > -1 && (i === 0 || v > order[i - 1])));
  assert.match(t, /at most 3 rounds/i);
});

test('review.md defines the reduced review and forbids calling it a pass', () => {
  const t = read('skills/showpiece/stages/review.md');
  assert.match(t, /exit code 3/i);
  assert.match(t, /browser review was not done/i);
  assert.match(t, /do not (say|report) (it )?pass/i);
});

test('review.md does not undo accepted patterns', () => {
  assert.match(read('skills/showpiece/stages/review.md'), /--accepted/);
});

test('reviewer-prompt.md gives the reviewer only captures, BRIEF, DIRECTION and the chosen concept', () => {
  const t = read('skills/showpiece/references/reviewer-prompt.md');
  for (const s of ['captures/', 'BRIEF.md', 'DIRECTION.md', 'chosen/']) assert.ok(t.includes(s), s);
  assert.match(t, /do not read the implementation history/i);
});

test('REVIEW template says build records the licenses and review completes them', () => {
  const section = read('skills/showpiece/templates/REVIEW.md').split(/^(?=## )/m).find((c) => c.startsWith('## Licenses\n')) ?? '';
  assert.match(section, /during build/i);
  assert.match(section, /review[^\n]*(checks|completes)/i);
});

const README_AND_EVALS = ['README.md', 'README.ko.md', 'evals/task-1-app.md', 'evals/task-2-landing.md'];

test('README explains the six-step flow, install for two agents, requirements and limits', () => {
  const t = read('README.md');
  for (const s of ['brief', 'scout', 'concepts', 'build', 'review', 'Node 20', 'Playwright', 'npx skills add', 'MIT']) assert.ok(t.includes(s), s);
  assert.match(t, /does not generate (images|assets)/i);
});

test('README.ko.md covers the same sections', () => {
  const en = headings(read('README.md'));
  assert.ok(en.length > 0, 'README.md has sections');
  assert.equal(headings(read('README.ko.md')).length, en.length);
});

test('each eval has a request, expected artifacts and pass criteria', () => {
  for (const f of ['evals/task-1-app.md', 'evals/task-2-landing.md']) {
    const t = read(f);
    for (const h of ['## Request', '## Expected artifacts', '## Pass criteria']) assert.ok(t.includes(h), `${f} ${h}`);
  }
});

// The demo in examples/ ships with the plugin, so an eval about the same product would hand the judge its answer.
test('eval 2 is not the product of the README demo', () => {
  const t = read('evals/task-2-landing.md');
  const demo = read('examples/demo-job/BRIEF.md').match(/^## Product verb\n\S+\. (\S+)/m)[1];
  assert.ok(!t.includes(demo), demo);
  assert.doesNotMatch(t, /\bkilns?\b|\bfirings?\b|\bpotters?\b/i);
});

test('every relative link in the READMEs and evals resolves to a file', () => {
  assert.deepEqual(brokenLinks(README_AND_EVALS), []);
});

// The access status changes over time, so it lives in the READMEs, not in notes that ship inside the skill.
test('agent notes do not state the repository access status', () => {
  for (const f of ['claude-code.md', 'codex.md', 'other-agents.md']) {
    assert.doesNotMatch(read(`skills/showpiece/references/agents/${f}`), /\bprivate\b/i, f);
  }
});

// ---- Design judgment, critique and design cases ----

const CASE_DIR = 'skills/showpiece/library/design-cases';
const CASE_FIELDS = [
  'Source', 'Checked', 'Screen', 'Brief', 'Conflict', 'Designer', 'Designer gained', 'Designer gave up',
  'Model', 'Model gained', 'Model gave up', 'Against the defaults', 'Flips when', 'Principle', 'Do not apply when', 'Outputs',
];

// File names of the cases, without index.md.
const caseFiles = () => readdirSync(path.join(ROOT, CASE_DIR)).filter((f) => f.endsWith('.md') && f !== 'index.md').sort();

test('design-judgment.md keeps four judgments apart and counts only reasons on record', () => {
  const t = read('skills/showpiece/library/design-judgment.md');
  for (const s of ['Defects', 'Fit to purpose', 'Distinctness', 'Intent']) assert.ok(t.includes(`| ${s} |`), s);
  assert.match(t, /never add the four into one score/i);
  assert.match(t, /fewer defects does not make the better design/i);
  assert.match(t, /a clean pattern scan is not a sign of quality/i);
  assert.match(t, /does not count/i);
  for (const s of ['BRIEF.md', 'concept.json', 'DIRECTION.md', 'chosen/index.html']) assert.ok(t.includes(s), s);
  assert.match(t, /never count the leads/i);
  assert.match(t, /build risk alone never removes a concept/i);
});

test('every design case fills every field once, with the cost of the designer\'s design', () => {
  const files = caseFiles();
  assert.ok(files.length >= 3, 'at least three cases');
  for (const f of files) {
    const t = read(`${CASE_DIR}/${f}`);
    for (const field of CASE_FIELDS) {
      const lines = t.split('\n').filter((l) => l.startsWith(`- ${field}: `));
      assert.equal(lines.length, 1, `${f}: one "${field}" line`);
      const least = field === 'Checked' ? 10 : 16;
      assert.ok(lines[0].length >= `- ${field}: `.length + least, `${f}: "${field}" is filled`);
    }
    assert.match(t, /^- Source: https:\/\//m, `${f}: source is a link`);
    assert.match(t, /^- Checked: \d{4}-\d{2}-\d{2}$/m, `${f}: checked date`);
    assert.equal((t.match(/^- Outputs: .*$/m)[0].match(/https:\/\//g) ?? []).length, 2, `${f}: two live outputs`);
    assert.doesNotMatch(t, /!\[/, `${f}: links and words only, no images`);
  }
});

test('the design-cases index lists every case and says when to read them', () => {
  const t = read(`${CASE_DIR}/index.md`);
  for (const f of caseFiles()) assert.ok(t.includes(`](${f})`), `index links ${f}`);
  assert.equal([...t.matchAll(/\]\(([a-z0-9-]+\.md)\)/g)].length, caseFiles().length, 'index lists only cases that exist');
  assert.match(t, /never read a case before the concepts exist/i);
  assert.match(t, /the designer is not always right/i);
  for (const s of ['## Rules', '## Case fields', '## Index', '## Adding a case']) assert.ok(t.includes(s), s);
});

test('design cases are read in the concepts stage only, after drawing', () => {
  assert.doesNotMatch(stageDoc('brief'), /design-cases/);
  assert.doesNotMatch(stageDoc('scout'), /design-cases/);
  const c = stageDoc('concepts');
  const at = (s) => c.indexOf(s);
  assert.ok(at('design-cases') > at('## Scan for common patterns'), 'cases come after the scan');
  assert.ok(at('## Compare the concepts') > at('## Scan for common patterns'), 'compare follows the scan');
  assert.ok(at('## Show the board') > at('## Compare the concepts'), 'the board is shown after the comparison');
});

test('concepts.md names the trade-off, the build risk and the comparison, with its rules', () => {
  const c = stageDoc('concepts');
  for (const s of ['`tradeoff`', '`implementationRisk`', '`concepts/comparison.json`', '`recommendation.switchTo`', 'templates/comparison.json', 'design-judgment.md']) assert.ok(c.includes(s), s);
  for (const [key] of CRITERIA) assert.ok(c.includes(`\`criteria.${key}\``), key);
  assert.match(c, /never count the leads/i);
  assert.match(c, /build risk alone never rules a concept out/i);
  assert.match(c, /the board is not ready to show without it/i);
  assert.match(c, /Accepted cost:/);
  assert.match(c, /Measured heading ratio:/);
  assert.match(c, /measure\.mjs --url/);
});

test('critique-rubric.md has ten numbered questions and gives no score', () => {
  const t = read('skills/showpiece/library/critique-rubric.md');
  const ids = [...t.matchAll(/^- \*\*C(\d+)\. /gm)].map((m) => Number(m[1]));
  assert.deepEqual(ids, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  for (const s of ['`pass`', '`minor`', '`major`', '`accepted`', '`N/A`']) assert.ok(t.includes(s), s);
  assert.match(t, /never add them up/i);
  assert.match(t, /Accepted patterns/);
});

test('review.md closes the door on reasons written after the build', () => {
  const r = stageDoc('review');
  for (const s of ['## What counts as a reason', 'critique-rubric.md', 'design-judgment.md', 'Accepted cost:', 'Measured heading ratio:']) assert.ok(r.includes(s), s);
  assert.match(r, /never change `DIRECTION\.md` or `direction\.json` during the review so that a row passes/i);
  assert.match(r, /a reason first thought of in review is not one/i);
  assert.match(r, /does not say the screens are good/i);
  assert.match(r, /\| Critique \|/);
  assert.ok(headings(read('skills/showpiece/templates/REVIEW.md')).includes('Critique'), 'REVIEW template has a Critique section');
});

test('reviewer-prompt.md asks for the critique and keeps accepted costs out of the defects', () => {
  const t = read('skills/showpiece/references/reviewer-prompt.md');
  assert.match(t, /Part 3, critique/);
  assert.ok(t.includes('critique-rubric.md'));
  assert.match(t, /is answered accepted/);
  assert.match(t, /^C<number>: pass \| minor \| major \| accepted \| N\/A/m);
});
