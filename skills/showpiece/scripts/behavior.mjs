#!/usr/bin/env node
// Replay each scenario in a fresh context. Only isolated, trusted local fixtures are supported.
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isMain } from './lib/is-main.mjs';
import { loadPlaywright, launchChromium, explain } from './lib/browser.mjs';
import { baselineIssue, fingerprint, inputs, viewports } from './lib/behavior-plan.mjs';
import { renderReport } from './lib/behavior-report.mjs';

const TIMEOUT = 3000;
const normalize = (s) => s.replace(/\s+/g, ' ').trim();
const brief = (v) => typeof v === 'string' ? v.slice(0, 180) : v;

function localTarget(value) {
  const url = new URL(value);
  if (url.username || url.password || url.search || url.hash) throw new Error('Use a test URL without credentials, query data or fragments');
  if (url.protocol === 'file:' && !url.host) return url;
  if (['http:', 'https:'].includes(url.protocol) && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) return url;
  throw new Error('Only a local file or loopback test server is supported');
}

function locate(page, target) {
  return typeof target === 'string' ? page.locator(target)
    : page.getByRole(target.role, { name: target.name, exact: true });
}

async function observe(el, check, expected) {
  if (check === 'visible') return el.isVisible();
  if (check === 'hidden') return el.isHidden();
  if (check === 'disabled') {
    // An ARIA announcement alone does not prevent activation.
    const disabled = await el.evaluate((node) => node.matches(':disabled') ? true : node.matches(':enabled') ? false : null);
    if (disabled === null) throw new Error('Expected a native form control');
    if (!disabled && await el.isDisabled()) return 'ARIA only';
    return disabled;
  }
  if (check === 'checked') return el.isChecked();
  if (check === 'value') return el.inputValue();
  if (check === 'attribute') return el.getAttribute(expected.name);
  return normalize(await el.innerText());
}

async function mismatch(page, step) {
  const el = locate(page, step.expect);
  const check = Object.keys(step).find((k) => k !== 'expect');
  const expected = step[check];
  const want = check === 'attribute' ? expected.value : expected;
  const count = await el.count();
  if (count !== 1 || (check !== 'hidden' && !await el.isVisible())) {
    return { status: 'unverified', reason: 'Target missing, ambiguous or hidden' };
  }
  const actual = await observe(el, check, expected);
  if (check === 'contains' ? actual.includes(normalize(want))
    : actual === (check === 'text' ? normalize(want) : want)) return null;
  return { status: 'different', check, expected: brief(want), actual: brief(actual) };
}

// All expectations for the same UI state must hold together, including after a short settling interval.
async function checkState(page, steps, result) {
  const start = result.completed;
  const end = Date.now() + TIMEOUT;
  let last, matched = false;
  do {
    result.completed = start;
    while (steps[result.completed]?.expect) {
      result.step = result.completed + 1;
      result.target = steps[result.completed].expect;
      last = await mismatch(page, steps[result.completed]);
      if (last) break;
      result.completed++;
    }
    if (!last && matched) return null;
    matched = !last;
    await page.waitForTimeout(matched ? 120 : 70);
  } while (Date.now() < end);
  return last ?? { status: 'unverified', reason: 'State did not settle in time' };
}

async function act(page, step) {
  const el = locate(page, step.click ?? step.select ?? step.fill ?? step.press);
  if (step.click) await el.click();
  else if (step.fill) await el.fill(step.value);
  else if (step.select) await el.selectOption({ value: step.value });
  else await el.press(step.key);
}

export async function runScenario(browser, url, [width, height], scenario, references, capture) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce',
    serviceWorkers: 'block', acceptDownloads: false, offline: url.protocol === 'file:' });
  const result = { name: scenario.name, width, height, completed: 0, step: 0 };
  let blocked = false;
  let pageError = false;
  let reason = 'Page did not load';
  try {
    await context.route('**/*', async (route) => {
      const req = route.request();
      const target = new URL(req.url());
      if (target.href === url.href && url.protocol === 'file:') return route.continue();
      if (url.protocol !== 'file:' && target.origin === url.origin && ['GET', 'HEAD'].includes(req.method())) {
        try {
          // Chromium may follow a redirect without routing its subsequent request.
          const response = await route.fetch({ maxRedirects: 0, timeout: 10000 });
          if (response.status() < 300 || response.status() >= 400) return route.fulfill({ response });
        } catch { /* mark the run incomplete below */ }
      }
      blocked = true;
      return route.abort();
    });
    await context.routeWebSocket('**/*', (socket) => { blocked = true; return socket.close(); });
    const page = await context.newPage();
    page.setDefaultTimeout(TIMEOUT);
    page.on('pageerror', () => { pageError = true; });
    const response = await page.goto(url.href, { waitUntil: 'load', timeout: 15000 });
    if (response && !response.ok()) throw new Error('Page did not load');
    if (url.protocol !== 'file:' && references.has(fingerprint(await response.body()))) {
      return { ...result, status: 'unverified', reason: 'The server returned a copy of a reference page' };
    }
    const snapshot = async (position) => {
      reason = 'Could not capture this state';
      await capture(page, position);
    };
    if (capture && !scenario.steps[0]?.expect) await snapshot(0);
    while (result.completed < scenario.steps.length) {
      const position = result.completed;
      const step = scenario.steps[result.completed];
      result.step = result.completed + 1;
      result.target = step.expect ?? step.click ?? step.select ?? step.fill ?? step.press;
      reason = 'Target missing, ambiguous, hidden or not actionable';
      let difference;
      if (step.expect) {
        difference = await checkState(page, scenario.steps, result);
        if (capture) await snapshot(position === 0 ? 0 : position + 1);
      }
      else {
        await act(page, step);
        result.completed++;
      }
      if (blocked || pageError) break;
      if (difference) return { ...result, ...difference };
    }
    if (blocked || pageError) throw new Error('Page unavailable');
    return { name: result.name, width, height, completed: result.completed, status: 'matched' };
  } catch {
    return { ...result, status: 'unverified', reason: blocked ? 'Blocked network request' : pageError ? 'Page script error' : reason };
  } finally {
    await context.close();
  }
}

export async function runBehavior(mode, job, target) {
  if (!['record', 'verify'].includes(mode)) throw new Error('Unknown behavior mode');
  const { plan, file, revision, sourceHash } = inputs(job);
  const lock = join(job, 'behavior.lock.json');
  const record = mode === 'record';
  if (record && existsSync(lock)) throw new Error('Existing baseline preserved. Use a fresh job for a new approval.');
  if (!record) {
    const issue = baselineIssue(job);
    if (issue) throw new Error(issue + '. Use the approved snapshot and plan.');
  }
  const url = record ? pathToFileURL(file) : localTarget(target);
  const local = url.protocol === 'file:' ? realpathSync(fileURLToPath(url)) : null;
  if (!record && local === realpathSync(file)) throw new Error('Verify the implementation, not the chosen file');
  const entryHash = local ? fingerprint(readFileSync(local)) : null;
  const references = new Set([sourceHash]);
  const folder = join(job, 'concepts');
  if (!record && existsSync(folder)) {
    for (const dir of readdirSync(folder, { withFileTypes: true })) {
      const original = join(folder, dir.name, 'index.html');
      if (dir.isDirectory() && existsSync(original)) references.add(fingerprint(readFileSync(original)));
    }
  }
  if (!record && references.has(entryHash)) throw new Error('Use an independent implementation, not a reference copy');
  const browser = await launchChromium(await loadPlaywright());
  const results = [];
  try {
    for (const viewport of viewports) {
      for (const scenario of plan.scenarios) results.push(await runScenario(browser, url, viewport, scenario, references));
    }
  } finally { await browser.close(); }
  if (inputs(job).revision !== revision || (!record && baselineIssue(job))) throw new Error('Baseline inputs changed during replay');
  if (local && entryHash !== fingerprint(readFileSync(local))) throw new Error('Page changed during replay');
  const status = results.some((r) => r.status === 'different') ? 'different'
    : results.some((r) => r.status === 'unverified') ? 'unverified' : record ? 'recorded' : 'preserved';
  const report = { version: 1, mode, status, revision, entryHash, checkedAt: new Date().toISOString(), results };
  const captures = join(job, 'captures', 'behavior');
  mkdirSync(captures, { recursive: true });
  const dir = mkdtempSync(join(captures, mode + '-'));
  const fileName = join(dir, 'report.json');
  const summary = join(dir, 'report.html');
  const json = JSON.stringify(report, null, 2) + '\n';
  writeFileSync(fileName, json);
  writeFileSync(summary, renderReport(report, plan));
  if (status === 'recorded') writeFileSync(lock, json, { flag: 'wx' });
  return { ...report, report: fileName, summary };
}

const usage = 'usage: node behavior.mjs record <jobDir> | verify <jobDir> --url <local-test-url>';
if (isMain(import.meta.url)) {
  const [mode, job, option, url] = process.argv.slice(2);
  if (!job || !(mode === 'record' && process.argv.length === 4 ||
      mode === 'verify' && option === '--url' && url && process.argv.length === 6)) {
    console.error(usage);
    process.exitCode = 2;
  } else {
    try {
      const result = await runBehavior(mode, resolve(job), url);
      console.log(JSON.stringify(result, null, 2));
      process.exitCode = result.status === 'different' ? 1 : result.status === 'unverified' ? 4 : 0;
    } catch (err) {
      const reason = err.code === 'EEXIST' ? 'Existing baseline preserved. Use a fresh job for a new approval.' : explain(err);
      console.error(JSON.stringify({ status: 'unverified', reason }));
      process.exitCode = ['NO_PLAYWRIGHT', 'NO_BROWSER'].includes(err.code) ? 3 : 4;
    }
  }
}
