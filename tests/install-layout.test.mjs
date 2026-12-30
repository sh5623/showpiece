import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BRIEF_HEADINGS } from '../skills/showpiece/scripts/gate.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'skills', 'showpiece');
const read = (p) => readFileSync(path.join(ROOT, p), 'utf8');
const roots = [];
after(() => roots.forEach((r) => rmSync(r, { recursive: true, force: true })));

function tempRoot(prefix) {
  const r = mkdtempSync(path.join(os.tmpdir(), prefix));
  roots.push(r);
  return r;
}
const run = (script, args, cwd) => spawnSync(process.execPath, [script, ...args], { cwd, encoding: 'utf8' });

// A job folder (space and Hangul in the name) whose BRIEF.md has every required section filled.
function makeJob() {
  const job = path.join(tempRoot('showpiece-install-'), '독서 모임 job');
  mkdirSync(job);
  writeFileSync(path.join(job, 'BRIEF.md'), BRIEF_HEADINGS.map((h) => `## ${h}\nFilled in.\n`).join('\n'));
  return job;
}

// Copies the skill to <tmp>/sp install/skills/showpiece (a space on purpose) and returns that path.
function installCopy() {
  const dest = path.join(tempRoot('showpiece-copy-'), 'sp install', 'skills', 'showpiece');
  cpSync(SRC, dest, { recursive: true });
  return dest;
}

test('the skill folder works after being copied somewhere else', () => {
  const dest = installCopy();
  const job = makeJob();
  for (const cwd of [os.tmpdir(), job]) {
    const gate = run(path.join(dest, 'scripts/gate.mjs'), ['scout', job], cwd);
    assert.equal(gate.status, 0, gate.stdout + gate.stderr);
    assert.match(gate.stdout, /^OK scout/);
    const scan = run(path.join(dest, 'scripts/slop-scan.mjs'), [job], cwd);
    assert.equal(scan.status, 0, scan.stdout + scan.stderr);
    const pick = run(path.join(dest, 'scripts/pick-type.mjs'), ['--mood', 'elegant'], cwd);
    assert.equal(pick.status, 0, pick.stdout + pick.stderr);
    assert.ok(pick.stdout.trim().length > 0);
  }
});

test('every CLI still runs when the skill folder is reached through a symlink', () => {
  const dest = installCopy();
  const link = path.join(tempRoot('showpiece-link-'), 'linked skill');
  symlinkSync(dest, link, 'dir');
  const job = makeJob();
  const cwd = os.tmpdir();
  const script = (n) => path.join(link, 'scripts', n);

  const gate = run(script('gate.mjs'), ['scout', job], cwd);
  assert.equal(gate.status, 0);
  assert.match(gate.stdout, /^OK scout/);
  const missing = run(script('gate.mjs'), ['concepts', job], cwd);
  assert.equal(missing.status, 1);
  assert.match(missing.stdout, /GO BACK TO/);

  assert.equal(run(script('slop-scan.mjs'), [job], cwd).status, 0);
  const hit = run(script('slop-scan.mjs'), [path.join(ROOT, 'tests/fixtures/slop/gradient-text.hit.html')], cwd);
  assert.equal(hit.status, 1);
  assert.match(hit.stdout, /gradient-text/);

  const pick = run(script('pick-type.mjs'), ['--mood', 'elegant'], cwd);
  assert.equal(pick.status, 0);
  assert.ok(pick.stdout.trim().length > 0);

  // These scripts print their usage and exit 2 when called with the wrong arguments. A silent 0 means the CLI never started.
  for (const name of ['concepts-check.mjs', 'capture.mjs', 'measure.mjs', 'mix.mjs', 'behavior.mjs', 'preview.mjs', 'proof.mjs']) {
    const r = run(script(name), [], cwd);
    assert.equal(r.status, 2, `${name}: ${r.stdout}${r.stderr}`);
    assert.match(r.stderr, /usage:/, name);
  }
});

test('SKILL.md has the capability table and points at the agent notes', () => {
  const t = read('skills/showpiece/SKILL.md');
  for (const s of ['No sub-agents', 'No browser', 'No web search', 'references/agents/']) assert.ok(t.includes(s), s);
  assert.ok(t.split('\n').length < 200);
});

test('agent notes exist for Claude Code and Codex and say what was verified', () => {
  const dir = 'skills/showpiece/references/agents';
  for (const f of ['claude-code.md', 'codex.md', 'other-agents.md']) assert.ok(existsSync(path.join(ROOT, dir, f)), f);
  for (const f of ['claude-code.md', 'codex.md']) {
    const t = read(`${dir}/${f}`);
    assert.match(t, /npx skills add/, f);
    assert.match(t, /Verified on 20\d\d-\d\d-\d\d/, f);
    for (const h of ['Install', 'Ask the user', 'Fresh-context reviewer', 'Open a local page', 'Playwright']) assert.ok(t.includes(h), `${f}: ${h}`);
  }
  assert.match(read(`${dir}/claude-code.md`), /plugin marketplace add/);
  const other = read(`${dir}/other-agents.md`);
  assert.match(other, /not verified end to end/i);
  for (const a of ['Cursor', 'Gemini CLI']) assert.ok(other.includes(a), a);
});
