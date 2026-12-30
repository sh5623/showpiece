// A portable, declarative subset of interactions for trusted local test pages.
// No JavaScript, URLs, raw CSS queries or file paths from the plan.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const string = (v) => typeof v === 'string' && !!v.trim() && v.length <= 500;
const object = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const keys = (obj, allowed) => object(obj) && Object.keys(obj).every((k) => allowed.includes(k));
const target = (v) => typeof v === 'string'
  ? /^(?:#[a-zA-Z_][\w-]*|\[data-[a-z0-9-]+(?:="[a-zA-Z0-9_.:-]+")?\])$/.test(v)
  : keys(v, ['role', 'name']) && string(v.name) && typeof v.role === 'string' &&
    /^(button|link|checkbox|radio|switch|tab|textbox|option|combobox|heading|slider|spinbutton)$/.test(v.role);

const checks = {
  text: string, contains: string,
  value: (v) => typeof v === 'string' && v.length <= 500,
  disabled: (v) => typeof v === 'boolean',
  checked: (v) => typeof v === 'boolean',
  visible: (v) => v === true,
  hidden: (v) => v === true,
  attribute: (v) => keys(v, ['name', 'value']) && string(v.name) && /^(aria|data)-[a-z0-9-]+$/.test(v.name) && string(v.value),
};

function validStep(step) {
  if (!object(step)) return false;
  if (target(step.click)) return keys(step, ['click']);
  if (target(step.fill)) return keys(step, ['fill', 'value']) && checks.value(step.value);
  if (target(step.select)) return keys(step, ['select', 'value']) && string(step.value);
  if (target(step.press)) return keys(step, ['press', 'key']) &&
    ['Enter', 'Space', 'Escape', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'End', 'Home', 'Tab'].includes(step.key);
  const type = Object.keys(step).find((k) => k !== 'expect');
  if (type === 'hidden' && typeof step.expect !== 'string') return false;
  return target(step.expect) && Object.hasOwn(checks, type) && keys(step, ['expect', type]) && checks[type](step[type]);
}

export function validatePlan(plan) {
  if (!keys(plan, ['version', 'scenarios']) || plan.version !== 1 || !Array.isArray(plan.scenarios) ||
      !plan.scenarios.length || plan.scenarios.length > 30) throw new Error('Expected behavior.json version 1 and 1–30 scenarios');
  const names = new Set();
  for (const row of plan.scenarios) {
    if (!keys(row, ['name', 'steps']) || !string(row.name) || names.has(row.name.trim())) throw new Error('Each scenario needs a unique name');
    names.add(row.name.trim());
    if (!Array.isArray(row.steps) || row.steps.length > 60) throw new Error(row.name + ': expected up to 60 steps');
    let acted = false;
    for (const [i, step] of row.steps.entries()) {
      if (!validStep(step)) throw new Error(row.name + ': invalid target, action or expectation at step ' + (i + 1));
      if (!step.expect) acted = true;
    }
    if (!acted || !row.steps.at(-1)?.expect) throw new Error(row.name + ': exercise an action and finish with an expectation');
  }
  return plan;
}

export const viewports = [[1440, 900], [390, 844]];
export function fingerprint(input) {
  return createHash('sha256').update(input).digest('hex');
}

export function planFor(job) {
  const path = join(job, 'behavior.json');
  return existsSync(path) ? validatePlan(JSON.parse(readFileSync(path, 'utf8'))) : null;
}

export function inputs(job) {
  const plan = planFor(job);
  if (!plan) throw new Error('Missing behavior.json');
  const file = join(job, 'chosen', 'index.html');
  const source = readFileSync(file);
  if (!source.toString().trim()) throw new Error('Empty chosen/index.html');
  const choice = join(job, 'chosen', 'mix.json');
  if (existsSync(choice)) {
    const mix = JSON.parse(readFileSync(choice, 'utf8'));
    if (mix.behavior && mix.behavior !== fingerprint(JSON.stringify(plan))) throw new Error('Behavior plan changed since selection');
    if (mix.source !== fingerprint(source)) throw new Error('Chosen mix changed since selection');
  }
  const revision = fingerprint(JSON.stringify([1, viewports, plan, fingerprint(source)]));
  return { plan, file, revision, sourceHash: fingerprint(source) };
}

export function baselineIssue(job) {
  const lock = join(job, 'behavior.lock.json');
  if (!existsSync(lock)) return 'missing behavior.lock.json';
  try {
    const { revision, plan, sourceHash } = inputs(job);
    const saved = JSON.parse(readFileSync(lock, 'utf8'));
    if (saved.revision !== revision) return 'chosen page or behavior plan changed';
    if (saved.version !== 1 || saved.mode !== 'record' || saved.status !== 'recorded' ||
        saved.entryHash !== sourceHash || !Array.isArray(saved.results) || saved.results.length !== viewports.length * plan.scenarios.length ||
        !viewports.every(([width, height]) => plan.scenarios.every(({ name, steps }) => saved.results.some((r) =>
          r.width === width && r.height === height && r.name === name && r.completed === steps.length && r.status === 'matched')))) {
      return 'baseline missing a successful scenario or viewport';
    }
  } catch (err) {
    return 'invalid baseline inputs: ' + err.message;
  }
  return null;
}
