// Type picker: free fonts from the type atlas for one mood, best first.
// Usage: node pick-type.mjs --mood <id> [--script latin|hangul] [--role display|body|label] [--json]
//   exit 0 fonts found (printed best first), 1 no font fits, 2 usage
// Order: fonts not marked overused come first, then the earlier the mood sits in a font's moods, the earlier the font.
// When no font carries the mood, the search widens once through the mood's near list in moods.json, closest first.
import { readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const SCRIPTS = ['latin', 'hangul'];
export const ROLES = ['display', 'body', 'label'];

// Found next to this script, so the picker works from any working directory and from a copied skill folder.
const LIBRARY = new URL('../library/', import.meta.url);
const readJson = (name) => JSON.parse(readFileSync(fileURLToPath(new URL(name, LIBRARY)), 'utf8'));

// { atlas, moods } from library/type-atlas.json and library/moods.json.
export function loadAtlas() {
  return { atlas: readJson('type-atlas.json'), moods: readJson('moods.json') };
}

function compareKeys(a, b) {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

// Entries that fit the script and role and carry one of moodIds, ranked by
// [overused, index of the first matching mood in moodIds, position of that mood in the entry, atlas order].
function rank(atlas, moodIds, { script, role }) {
  const hits = [];
  atlas.forEach((entry, index) => {
    if (script && !entry.scripts.includes(script)) return;
    if (role && entry.role !== role) return;
    const m = moodIds.findIndex((id) => entry.moods.includes(id));
    if (m !== -1) hits.push({ entry, key: [entry.overused ? 1 : 0, m, entry.moods.indexOf(moodIds[m]), index] });
  });
  return hits.sort((a, b) => compareKeys(a.key, b.key)).map((h) => h.entry);
}

// { entries, widenedThrough }: widenedThrough lists the near moods searched when the mood itself had no font, else [].
export function lookup(query, data = loadAtlas()) {
  const mood = String(query?.mood ?? '').trim().toLowerCase();
  const filters = { script: query?.script, role: query?.role };
  const direct = rank(data.atlas, [mood], filters);
  if (direct.length > 0) return { entries: direct, widenedThrough: [] };
  const near = data.moods.find((m) => m.id === mood)?.near ?? [];
  return { entries: rank(data.atlas, near, filters), widenedThrough: near };
}

// pickType({ mood, script?, role? }) -> atlas entries, best first; [] when nothing fits.
export function pickType(query, data) {
  return lookup(query, data).entries;
}

// ---- CLI ----

const USAGE = 'usage: node pick-type.mjs --mood <id> [--script latin|hangul] [--role display|body|label] [--json]\n';

function parseArgs(argv) {
  const args = { json: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') args.json = true;
    else if (a === '--mood' || a === '--script' || a === '--role') {
      const value = argv[i + 1];
      if (value === undefined || value.startsWith('--')) return null;
      args[a.slice(2)] = value;
      i++;
    } else return null;
  }
  if (!args.mood || !args.mood.trim()) return null;
  if (args.script !== undefined && !SCRIPTS.includes(args.script)) return null;
  if (args.role !== undefined && !ROLES.includes(args.role)) return null;
  return args;
}

function describe(e, i) {
  const lines = [
    `${i + 1}. ${e.font} (${e.role}; ${e.scripts.join(', ')}; ${e.license})`,
    `   moods: ${e.moods.join(', ')}`,
    `   scene: ${e.scene}`,
    `   avoid when: ${e.avoidWhen}`,
  ];
  if (e.pairsWith.length > 0) lines.push(`   pairs with: ${e.pairsWith.join(', ')}`);
  if (e.hangulCounterpart) lines.push(`   hangul counterpart: ${e.hangulCounterpart}`);
  lines.push(`   load: ${e.load}`, `   license: ${e.licenseUrl} (verified ${e.verifiedOn})`);
  if (e.overused) lines.push('   overused: common in generated pages, so pick it only with a reason');
  return lines.join('\n');
}

function main(argv) {
  const args = parseArgs(argv);
  if (!args) {
    process.stderr.write(USAGE);
    return 2;
  }
  const data = loadAtlas();
  const mood = args.mood.trim().toLowerCase();
  const { entries, widenedThrough } = lookup(args, data);
  if (args.json) {
    process.stdout.write(`${JSON.stringify(entries, null, 2)}\n`);
    return entries.length > 0 ? 0 : 1;
  }
  const filters = [args.script && `script ${args.script}`, args.role && `role ${args.role}`].filter(Boolean);
  const scope = `mood "${mood}"${filters.length > 0 ? ` (${filters.join(', ')})` : ''}`;
  if (entries.length === 0) {
    if (!data.moods.some((m) => m.id === mood)) {
      process.stdout.write(`unknown ${scope}. Known moods: ${data.moods.map((m) => m.id).join(', ')}\n`);
    } else {
      const near = widenedThrough.length > 0 ? `, not even through its near moods: ${widenedThrough.join(', ')}` : '';
      process.stdout.write(`no font for ${scope}${near}\n`);
    }
    return 1;
  }
  const head = widenedThrough.length > 0
    ? `no font for ${scope}; widened through its near moods: ${widenedThrough.join(', ')}`
    : `${entries.length} font${entries.length === 1 ? '' : 's'} for ${scope}, best first`;
  process.stdout.write(`${head}\n\n${entries.map(describe).join('\n\n')}\n`);
  return 0;
}

// Node loads the main module from its real path, so compare real paths: run through a symlink
// (a linked skill folder, or macOS /var -> /private/var), the CLI must still start.
function isMain() {
  try {
    return pathToFileURL(realpathSync(process.argv[1])).href === import.meta.url;
  } catch {
    return false;
  }
}

if (process.argv[1] && isMain()) {
  process.exitCode = main(process.argv.slice(2));
}
