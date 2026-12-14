import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const { loadPlaywright, launchChromium, explain } = await import(
  pathToFileURL(path.join(here, '..', 'skills', 'showpiece', 'scripts', 'lib', 'browser.mjs')).href
);

const roots = [];
after(() => roots.forEach((r) => rmSync(r, { recursive: true, force: true })));

// <tmp>/<unique>/my app (a space on purpose), with an empty node_modules.
function project() {
  const root = mkdtempSync(path.join(os.tmpdir(), 'showpiece-pw-'));
  roots.push(root);
  const dir = path.join(root, 'my app');
  mkdirSync(path.join(dir, 'node_modules'), { recursive: true });
  return dir;
}

// A package folder with a package.json and an index.js.
function fakePackage(dir, name, version, body) {
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name, version, main: 'index.js' }));
  writeFileSync(path.join(dir, 'index.js'), body);
}

// A stand-in Playwright whose chromium says where it came from and fails to launch the way Playwright does when its
// browser is missing.
const fakePlaywright = (from) =>
  "module.exports = { chromium: { from: '" + from + "', launch: async () => { throw new Error(\"browserType.launch: Executable doesn't exist at /nowhere\"); } } };\n";

// A directory link, as pnpm makes them; a junction on Windows, where it needs no extra rights.
function link(target, at) {
  mkdirSync(path.dirname(at), { recursive: true });
  symlinkSync(target, at, 'junction');
}

// The pnpm layout of a project that lists only @playwright/test: both packages live in node_modules/.pnpm, the project
// sees only @playwright/test, and only @playwright/test sees playwright.
function pnpmProject({ version = '9.1.0', withPlaywright = true, testBody = "module.exports = require('playwright');\n" } = {}) {
  const dir = project();
  const store = path.join(dir, 'node_modules', '.pnpm');
  const testDir = path.join(store, '@playwright+test@' + version, 'node_modules', '@playwright', 'test');
  fakePackage(testDir, '@playwright/test', version, testBody);
  link(testDir, path.join(dir, 'node_modules', '@playwright', 'test'));
  if (withPlaywright) {
    const pwDir = path.join(store, 'playwright@' + version, 'node_modules', 'playwright');
    fakePackage(pwDir, 'playwright', version, fakePlaywright('pnpm store'));
    link(pwDir, path.join(store, '@playwright+test@' + version, 'node_modules', 'playwright'));
  }
  return dir;
}

test('a pnpm project with only @playwright/test uses the playwright that @playwright/test depends on', async () => {
  const pw = await loadPlaywright({ projectDir: pnpmProject() });
  assert.equal(pw.chromium.from, 'pnpm store');
});

test('@playwright/test itself is used when its playwright cannot be found', async () => {
  const pw = await loadPlaywright({ projectDir: pnpmProject({ withPlaywright: false, testBody: fakePlaywright('test package') }) });
  assert.equal(pw.chromium.from, 'test package');
});

test("the project's own playwright comes before its @playwright/test", async () => {
  const dir = pnpmProject();
  fakePackage(path.join(dir, 'node_modules', 'playwright'), 'playwright', '9.2.0', fakePlaywright('project'));
  const pw = await loadPlaywright({ projectDir: dir });
  assert.equal(pw.chromium.from, 'project');
});

test('a project without Playwright falls back to the one beside the scripts, or says it is missing', async () => {
  const r = await loadPlaywright({ projectDir: project() }).then(
    (pw) => pw,
    (e) => e,
  );
  if (r instanceof Error) assert.equal(r.code, 'NO_PLAYWRIGHT');
  else assert.equal(typeof r.chromium.launch, 'function');
});

test('a missing browser names the version of the Playwright that was loaded', async () => {
  const err = await launchChromium(await loadPlaywright({ projectDir: pnpmProject({ version: '9.3.1' }) })).catch((e) => e);
  assert.equal(err.code, 'NO_BROWSER');
  assert.equal(err.version, '9.3.1');
  const text = explain(err);
  assert.match(text, /npx playwright@9\.3\.1 install chromium/);
  assert.ok(!text.includes('\n'));
});
