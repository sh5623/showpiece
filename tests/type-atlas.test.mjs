import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lookup, pickType } from '../skills/showpiece/scripts/pick-type.mjs';

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'showpiece');
const CLI = path.join(SKILL, 'scripts', 'pick-type.mjs');
const readJson = (rel) => JSON.parse(readFileSync(path.join(SKILL, rel), 'utf8'));
const moods = readJson('library/moods.json');
const atlas = readJson('library/type-atlas.json');
const byName = new Map(atlas.map((e) => [e.font, e]));

const roots = [];
after(() => roots.forEach((r) => rmSync(r, { recursive: true, force: true })));

const FIELDS = ['font', 'role', 'scripts', 'moods', 'scene', 'avoidWhen', 'pairsWith', 'hangulCounterpart', 'license', 'licenseUrl', 'load', 'verifiedOn', 'overused'];
const ROLES = ['display', 'body', 'label'];
const SCRIPTS = ['latin', 'hangul'];
const LICENSES = ['OFL-1.1', 'Apache-2.0', 'MIT', 'Ubuntu-1.0'];
const FIRST_MOODS = ['elegant', 'sweet', 'energetic', 'futuristic', 'bold-statement', 'calm', 'playful', 'trustworthy', 'editorial', 'technical', 'luxurious', 'friendly', 'retro', 'minimal', 'handmade', 'cinematic'];
const OVERUSED = ['Inter', 'Geist', 'Space Grotesk', 'Instrument Serif', 'Fraunces', 'Playfair Display', 'Poppins'];

const isText = (v) => typeof v === 'string' && v.trim() !== '';
const isTextList = (v) => Array.isArray(v) && v.every(isText);

function run(args, cwd = os.tmpdir(), cli = CLI) {
  return spawnSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8' });
}

test('every entry has all fields, an allowed license, a licenseUrl and an ISO verifiedOn', () => {
  assert.ok(atlas.length > 0);
  assert.equal(byName.size, atlas.length, 'font names are unique');
  for (const e of atlas) {
    const name = e.font;
    assert.deepEqual(Object.keys(e).sort(), [...FIELDS].sort(), name);
    assert.ok(isText(e.font), 'font');
    assert.ok(ROLES.includes(e.role), `${name}: role`);
    assert.ok(e.scripts.length > 0 && e.scripts.every((s) => SCRIPTS.includes(s)), `${name}: scripts`);
    assert.ok(isTextList(e.moods) && e.moods.length > 0, `${name}: moods`);
    assert.ok(isText(e.scene) && isText(e.avoidWhen), `${name}: scene and avoidWhen`);
    assert.ok(isTextList(e.pairsWith), `${name}: pairsWith`);
    assert.ok(e.hangulCounterpart === null || isText(e.hangulCounterpart), `${name}: hangulCounterpart`);
    assert.ok(LICENSES.includes(e.license), `${name}: license ${e.license}`);
    assert.match(e.licenseUrl, /^https:\/\/\S+$/, `${name}: licenseUrl`);
    assert.ok(isText(e.load) && !e.load.includes('\n'), `${name}: load is one line`);
    assert.match(e.verifiedOn, /^\d{4}-\d{2}-\d{2}$/, `${name}: verifiedOn`);
    assert.equal(new Date(`${e.verifiedOn}T00:00:00Z`).toISOString().slice(0, 10), e.verifiedOn, `${name}: verifiedOn is a real date`);
    assert.equal(typeof e.overused, 'boolean', `${name}: overused`);
  }
});

test('every mood in the atlas exists in moods.json; moods.json has 15+ moods', () => {
  assert.ok(moods.length >= 15);
  const ids = moods.map((m) => m.id);
  assert.equal(new Set(ids).size, ids.length, 'mood ids are unique');
  for (const id of FIRST_MOODS) assert.ok(ids.includes(id), id);
  for (const m of moods) {
    assert.deepEqual(Object.keys(m).sort(), ['id', 'label', 'near'], m.id);
    assert.ok(isText(m.id) && isText(m.label) && isTextList(m.near), m.id);
    for (const n of m.near) assert.ok(ids.includes(n) && n !== m.id, `${m.id} near ${n}`);
  }
  for (const e of atlas) for (const m of e.moods) assert.ok(ids.includes(m), `${e.font}: ${m}`);
});

test('each mood has 2+ latin display fonts and 1+ hangul display font', () => {
  for (const m of moods) {
    assert.ok(atlas.filter((e) => e.role === 'display' && e.scripts.includes('latin') && e.moods.includes(m.id)).length >= 2, m.id);
    assert.ok(atlas.filter((e) => e.role === 'display' && e.scripts.includes('hangul') && e.moods.includes(m.id)).length >= 1, m.id);
  }
});

test('a latin-only display font names a hangulCounterpart that exists in the atlas with hangul script', () => {
  for (const e of atlas) {
    if (e.role === 'display' && !e.scripts.includes('hangul')) assert.ok(isText(e.hangulCounterpart), `${e.font} names no hangulCounterpart`);
    if (e.hangulCounterpart !== null) {
      const c = byName.get(e.hangulCounterpart);
      assert.ok(c && c.scripts.includes('hangul'), `${e.font} -> ${e.hangulCounterpart}`);
    }
  }
});

test('every pairsWith target exists in the atlas with role body', () => {
  for (const e of atlas) {
    for (const p of e.pairsWith) assert.equal(byName.get(p)?.role, 'body', `${e.font} -> ${p}`);
  }
});

test('seed fonts are present with their moods', () => {
  const seeds = [
    ['Bodoni Moda', 'elegant', 'jazz concert poster'],
    ['Shrikhand', 'sweet', 'cherry dessert'],
    ['Boldonse', 'energetic', 'sunny breakfast menu'],
    ['Unbounded', 'futuristic', 'moon observation'],
    ['Climate Crisis', 'bold-statement', 'one word, shouted'],
  ];
  for (const [font, mood, scene] of seeds) {
    const e = byName.get(font);
    assert.ok(e, font);
    assert.equal(e.role, 'display', font);
    assert.ok(e.moods.includes(mood), `${font}: ${mood}`);
    assert.ok(e.scene.toLowerCase().includes(scene), `${font}: scene`);
  }
  const pretendard = byName.get('Pretendard');
  assert.ok(pretendard, 'Pretendard');
  assert.equal(pretendard.role, 'body');
  assert.ok(pretendard.scripts.includes('hangul'));
});

test('the fonts research names as overused are marked overused', () => {
  for (const font of OVERUSED) assert.equal(byName.get(font)?.overused, true, font);
});

// A minimal atlas entry for pickType fixtures.
const entry = (font, over = {}) => ({ font, role: 'display', scripts: ['latin'], moods: [], overused: false, ...over });

test('pickType puts non-overused fonts first and widens through near moods', () => {
  assert.equal(pickType({ mood: 'elegant', role: 'display' })[0].overused, false);
  assert.ok(pickType({ mood: 'elegant', script: 'hangul', role: 'display' }).every((e) => e.scripts.includes('hangul')));

  // Real data: overused fonts come after every other font, and the mood's position orders the rest.
  const picked = pickType({ mood: 'editorial', role: 'display' });
  const firstOverused = picked.findIndex((e) => e.overused);
  assert.ok(firstOverused > 0 && picked.slice(firstOverused).every((e) => e.overused));
  const positions = picked.slice(0, firstOverused).map((e) => e.moods.indexOf('editorial'));
  assert.deepEqual(positions, [...positions].sort((a, b) => a - b));

  const data = {
    moods: [
      { id: 'a', label: 'A', near: ['b', 'c'] },
      { id: 'b', label: 'B', near: ['a'] },
      { id: 'c', label: 'C', near: [] },
      { id: 'd', label: 'D', near: [] },
    ],
    atlas: [
      entry('One', { moods: ['b'], overused: true }),
      entry('Two', { moods: ['c'] }),
      entry('Three', { moods: ['c', 'b'] }),
      entry('Four', { moods: ['b'] }),
      entry('Body', { moods: ['b'], role: 'body', scripts: ['latin', 'hangul'] }),
    ],
  };
  const names = (q) => pickType(q, data).map((e) => e.font);
  // A mood with matches never widens.
  assert.deepEqual(names({ mood: 'b', role: 'display' }), ['Four', 'Three', 'One']);
  // No font for "a": widen once through b, then c; the near order comes before the position.
  assert.deepEqual(names({ mood: 'a', role: 'display' }), ['Four', 'Three', 'Two', 'One']);
  assert.deepEqual(names({ mood: 'a', script: 'hangul' }), ['Body']);
  // Widening happens once: "d" has no near moods, so nothing comes back.
  assert.deepEqual(names({ mood: 'd' }), []);
});

test('pickType returns [] for an unknown mood with no near match; CLI exits 1', () => {
  assert.deepEqual(pickType({ mood: 'no-such-mood' }), []);
  const r = run(['--mood', 'no-such-mood']);
  assert.equal(r.status, 1, r.stderr);
  assert.match(r.stdout, /no-such-mood/);
  assert.equal(r.stderr, '');
});

test('CLI prints the picked fonts and exits 0, from any working directory', () => {
  const r = run(['--mood', 'elegant', '--script', 'hangul', '--role', 'display']);
  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.stdout.includes(pickType({ mood: 'elegant', script: 'hangul', role: 'display' })[0].font));

  const j = run(['--mood', 'sweet', '--role', 'display', '--json']);
  assert.equal(j.status, 0, j.stderr);
  assert.deepEqual(JSON.parse(j.stdout), pickType({ mood: 'sweet', role: 'display' }));

  // Installed as a copied skill folder (with a space in its path) and run from somewhere else.
  const root = mkdtempSync(path.join(os.tmpdir(), 'pick-type-'));
  roots.push(root);
  const copy = path.join(root, 'copied skill');
  cpSync(SKILL, copy, { recursive: true });
  const c = run(['--mood', 'elegant'], root, path.join(copy, 'scripts', 'pick-type.mjs'));
  assert.equal(c.status, 0, c.stderr);
  assert.ok(c.stdout.trim().length > 0);
});

test('CLI --json keeps stdout a JSON array and says on stderr when it widened to near moods', () => {
  const queries = moods.flatMap((m) => ROLES.map((role) => ({ mood: m.id, role })));
  const widened = queries.find((q) => {
    const r = lookup(q);
    return r.widenedThrough.length > 0 && r.entries.length > 0;
  });
  assert.ok(widened, 'the atlas has a mood and role that widen');
  const r = run(['--mood', widened.mood, '--role', widened.role, '--json']);
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout), lookup(widened).entries);
  assert.equal(r.stderr, `no font for mood "${widened.mood}" (role ${widened.role}); widened through its near moods: ${lookup(widened).widenedThrough.join(', ')}\n`);
  const direct = run(['--mood', 'sweet', '--role', 'display', '--json']);
  assert.equal(direct.status, 0);
  assert.equal(direct.stderr, '');
});

test('CLI exits 2 with usage on a wrong command', () => {
  for (const args of [[], ['--mood'], ['--mood', 'elegant', '--script', 'cyrillic'], ['--mood', 'elegant', '--role', 'hero'], ['--mood', 'elegant', '--size', '3'], ['elegant']]) {
    const r = run(args);
    assert.equal(r.status, 2, args.join(' '));
    assert.match(r.stderr, /usage: node pick-type\.mjs/, args.join(' '));
    assert.equal(r.stdout, '', args.join(' '));
  }
});
