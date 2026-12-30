#!/usr/bin/env node
// Inspect each proposed design at the same moments, before the user makes a choice.
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { planFor, viewports } from './lib/behavior-plan.mjs';
import { loadPlaywright, launchChromium, explain } from './lib/browser.mjs';
import { isMain } from './lib/is-main.mjs';
import { runScenario } from './behavior.mjs';

// Inspect the viewport as a person left it. Scrolling to read the result would conceal a real problem.
function inspect(targets) {
  const cues = [];
  const root = document.documentElement;
  if (root.scrollWidth > root.clientWidth + 1) cues.push('Horizontal overflow');
  const rect = (node) => node.getBoundingClientRect();
  const unique = (cue) => { if (!cues.includes(cue)) cues.push(cue); };
  const controls = document.querySelectorAll('button, a[href], select, input, textarea, [role="button"]');
  for (const el of controls) {
    const r = rect(el);
    if (!r.width || !r.height || r.top >= innerHeight || r.bottom <= 0 || !el.checkVisibility({opacityProperty:true,visibilityProperty:true})) continue;
    const label = (el.getAttribute('aria-label') || el.innerText || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 55);
    if (Math.min(r.width, r.height) < 24) unique('Small target · ' + label);
    const css = getComputedStyle(el);
    if (['hidden', 'clip'].includes(css.overflowX) && el.scrollWidth > el.clientWidth + 1 ||
        ['hidden', 'clip'].includes(css.overflowY) && el.scrollHeight > el.clientHeight + 1) unique('Clipped control · ' + label);
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (x < 0 || x >= innerWidth || y < 0 || y >= innerHeight || el.matches(':disabled') || css.pointerEvents === 'none') continue;
    const hit = document.elementFromPoint(x, y);
    if (!el.contains(hit) && hit?.closest('label')?.control !== el) unique('Check overlap · ' + label);
  }
  for (const selector of targets) {
    const el = document.querySelector(selector);
    if (!el) continue;
    const r = rect(el);
    if (r.top < -1 || r.left < -1 || r.bottom > innerHeight + 1 || r.right > innerWidth + 1) {
      unique('Outside view · ' + selector);
    }
  }
  return cues;
}

function moments(steps) {
  const rows = [{ position: 0, title: 'Opening view', targets: [], labels: [] }];
  let title = 'Initial checks';
  for (const [i, step] of steps.entries()) {
    if (!step.expect) {
      const action = ['click', 'fill', 'press', 'select'].find((k) => step[k]);
      const target = step[action];
      title = 'After ' + action + (step.press ? ' ' + step.key : '') + ' · ' +
        (typeof target === 'string' ? target : target.name);
      continue;
    }
    if (i > 0 && !steps[i - 1].expect) rows.push({ position: i + 1, title, targets: [], labels: [] });
    if (typeof step.expect === 'string' && !step.hidden) rows.at(-1).targets.push(step.expect);
    if (step.text || step.contains) rows.at(-1).labels.push(step.text ?? step.contains);
  }
  return rows;
}

export async function proof(job) {
  const folder = join(job, 'concepts');
  const ids = readdirSync(folder, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith('.')).map((e) => e.name).sort();
  if (!ids.length) throw new Error('No concepts');
  const plan = planFor(job);
  const scenarios = plan?.scenarios ?? [{ name: 'Opening view only', steps: [] }];
  const groups = scenarios.map(({name, steps}) => ({ name, views: moments(steps) }));
  const runs = [];
  const browser = await launchChromium(await loadPlaywright());
  let out;
  try {
    const captures = join(job, 'captures', 'proof');
    mkdirSync(captures, { recursive: true });
    out = mkdtempSync(join(captures, 'review-'));
    for (const [index, id] of ids.entries()) {
      const url = pathToFileURL(join(folder, id, 'index.html'));
      for (const size of viewports) {
        for (const [group, scenario] of scenarios.entries()) {
          const frames = [];
          const capture = async (page, position) => {
            const view = groups[group].views.find((v) => v.position === position);
            const file = [index, size[0], group, position].join('-') + '.png';
            await page.evaluate(() => document.fonts.ready);
            const cues = await page.evaluate(inspect, view.targets);
            await page.screenshot({ path: join(out, file), timeout: 10000 });
            frames.push({ position, file, cues });
          };
          const result = await runScenario(browser, url, size, scenario, new Set(), capture);
          runs.push({ id, group, frames, ...result });
        }
      }
    }
  } finally { await browser.close(); }
  const data = { version: 1, interactive: !!plan, groups, runs };
  const template = readFileSync(new URL('../templates/proof.html', import.meta.url), 'utf8');
  const file = join(out, 'index.html');
  writeFileSync(file, template.replace('{{data}}', () => JSON.stringify(data).replace(/</g, '\\u003c')));
  writeFileSync(join(out, 'report.json'), JSON.stringify(data, null, 2) + '\n');
  return { file, ...data };
}

if (isMain(import.meta.url)) {
  const [job, ...args] = process.argv.slice(2);
  if (!job || job.startsWith('--') || args.length) {
    console.error('usage: node proof.mjs <jobDir>');
    process.exitCode = 2;
  } else {
    try {
      const { file, runs } = await proof(resolve(job));
      console.log(file);
      for (const r of runs) {
        const count = r.frames.reduce((n, f) => n + f.cues.length, 0);
        console.log(r.id, r.width, r.name, r.status === 'matched' ? 'captured' : r.status, count + ' cues');
      }
      if (runs.some((r) => r.status === 'unverified')) process.exitCode = 4;
      else if (runs.some((r) => r.status === 'different')) process.exitCode = 1;
    } catch (err) {
      console.error(explain(err));
      process.exitCode = ['NO_PLAYWRIGHT', 'NO_BROWSER'].includes(err.code) ? 3 : 4;
    }
  }
}
