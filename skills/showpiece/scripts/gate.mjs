// Stage gate: checks that the files a stage needs are filled in.
// Usage: node gate.mjs <scout|concepts|build|review> <jobDir>   (exit 0 pass, 1 missing, 2 usage or no job folder)
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { isMain } from './lib/is-main.mjs';
import { parseSections, isFilled, stripComments } from './lib/md.mjs';
import { baselineIssue } from './lib/behavior-plan.mjs';

export const BRIEF_HEADINGS = ["Product verb","Users and frequency","Screen purpose","Functions and content","Screens","Mood words","Dislikes","Loved references","Assets","Required states","Languages","Stack and constraints","Failure conditions"];
export const DIRECTION_HEADINGS = ["User's choice","Chosen concept","Signature move","Type","Color roles","Scale and spacing","Motion budget","Layout principles","Accepted patterns","Not doing"];
export const DIRECTION_DEFAULTS = {
  accentColors: [],
  headingRatioMin: 4,
  headingLineHeightMax: 1.05,
  motionMaxMs: 400,
  accentAreaWarn: 0.15,
  widths: [1440, 768, 390],
  acceptedPatterns: [],
  fixedAxes: [],
  primaryScreen: '',
};
export const STAGES = ['scout', 'concepts', 'build', 'review'];
export const SITE_LIST_MAX = 2;

const ORDER = ['brief', 'scout', 'concepts', 'build'];

function readText(jobDir, name) {
  const p = path.join(jobDir, name);
  return existsSync(p) ? readFileSync(p, 'utf8') : null;
}

function checkHeadings(jobDir, file, headings, goBack, extra = {}) {
  const text = readText(jobDir, file);
  if (text === null) return [{ item: file, goBack }];
  const sections = parseSections(text);
  const out = [];
  for (const h of headings) {
    const body = sections.get(h);
    const ok = isFilled(body) && (extra[h] ? extra[h](stripComments(body)) : true);
    if (!ok) out.push({ item: `${file}#${h}`, goBack });
  }
  return out;
}

// "Looking for" is checked only when the file has that section, so a job started from the earlier template still passes.
// Cards that say "From: site list" came from library/reference-sites.md; a job may adopt at most SITE_LIST_MAX of them.
function checkReferences(jobDir) {
  const text = readText(jobDir, 'REFERENCES.md');
  if (text === null) return [{ item: 'REFERENCES.md', goBack: 'scout' }];
  const sections = parseSections(text);
  const out = [];
  if (sections.has('Looking for') && !isFilled(sections.get('Looking for'))) out.push({ item: 'REFERENCES.md#Looking for', goBack: 'scout' });
  const adopted = stripComments(sections.get('Adopted') ?? '');
  const hasCard = /^### +\S/m.test(adopted);
  if (!hasCard && !isFilled(sections.get('No references'))) out.push({ item: 'REFERENCES.md#Adopted', goBack: 'scout' });
  const fromList = (adopted.match(/^[ \t]*[-*][ \t]*From:[ \t]*site list\b/gim) ?? []).length;
  if (fromList > SITE_LIST_MAX) out.push({ item: `REFERENCES.md#Adopted (at most ${SITE_LIST_MAX} cards from the site list, found ${fromList})`, goBack: 'scout' });
  return out;
}

function checkDirection(jobDir) {
  const out = checkHeadings(jobDir, 'DIRECTION.md', DIRECTION_HEADINGS, 'concepts', {
    "User's choice": (body) => /^> [^\S\r\n]*[^\s>]/m.test(body),
  });
  const json = readText(jobDir, 'direction.json');
  let ok = false;
  if (json !== null) {
    try {
      const data = JSON.parse(json);
      ok = data !== null && typeof data === 'object' && Array.isArray(data.accentColors);
    } catch {
      ok = false;
    }
  }
  if (!ok) out.push({ item: 'direction.json', goBack: 'concepts' });
  if (!existsSync(path.join(jobDir, 'chosen', 'index.html'))) out.push({ item: 'chosen/index.html', goBack: 'concepts' });
  const recipe = readText(jobDir, 'chosen/mix.json');
  let expectsPlan = false;
  if (recipe !== null) {
    try { expectsPlan = !!JSON.parse(recipe).behavior; }
    catch { out.push({ item: 'chosen/mix.json', goBack: 'concepts' }); }
  }
  if (expectsPlan || ['behavior.json', 'behavior.lock.json'].some((name) => existsSync(path.join(jobDir, name)))) {
    const issue = baselineIssue(jobDir);
    if (issue) out.push({ item: 'behavior.lock.json (' + issue + ')', goBack: 'concepts' });
  }
  return out;
}

export function checkGate(stage, jobDir) {
  if (!STAGES.includes(stage)) throw new Error(`unknown stage: ${stage}`);
  const problems = checkHeadings(jobDir, 'BRIEF.md', BRIEF_HEADINGS, 'brief');
  if (stage !== 'scout') problems.push(...checkReferences(jobDir));
  if (stage === 'build' || stage === 'review') problems.push(...checkDirection(jobDir));
  const goBackTo = problems.length === 0 ? null : ORDER[Math.min(...problems.map((p) => ORDER.indexOf(p.goBack)))];
  return { ok: problems.length === 0, missing: problems.map((p) => p.item), goBackTo };
}

function main(argv) {
  const [stage, jobDir] = argv;
  if (!STAGES.includes(stage) || !jobDir || argv.length !== 2) {
    process.stderr.write(`usage: node gate.mjs <${STAGES.join('|')}> <jobDir>\n`);
    return 2;
  }
  const dir = path.resolve(jobDir);
  // A wrong path is a wrong command, not a brief to go back to.
  if (!statSync(dir, { throwIfNoEntry: false })?.isDirectory()) {
    process.stderr.write(`job folder not found: ${dir}\n`);
    return 2;
  }
  const r = checkGate(stage, dir);
  if (r.ok) {
    process.stdout.write(`OK ${stage}\n`);
    return 0;
  }
  process.stdout.write(r.missing.map((m) => `MISSING ${m}\n`).join('') + `GO BACK TO: ${r.goBackTo}\n`);
  return 1;
}

if (isMain(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
