// Pattern scan: finds common generated-page defaults in source files, using library/slop-catalog.json.
// Usage: node slop-scan.mjs <path...> [--accepted id,id] [--json]
//   exit 0 nothing found, 1 findings, 2 usage or unreadable path
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CATALOG = fileURLToPath(new URL('../library/slop-catalog.json', import.meta.url));
const EXTENSIONS = new Set(['.html', '.css', '.scss', '.js', '.jsx', '.ts', '.tsx', '.vue', '.svelte', '.astro']);
const SKIP_DIRS = new Set(['node_modules', 'dist', 'build', '.next']);
const JOB_SKIP = new Set(['refs', 'captures']);
const MAX_BYTES = 512 * 1024;
const EXCERPT_MAX = 159;

export function loadCatalog() {
  return JSON.parse(readFileSync(CATALOG, 'utf8')).map((rule) => ({
    ...rule,
    re: new RegExp(rule.pattern, [...new Set(`g${rule.flags ?? 'i'}`)].join('')),
    alsoRe: rule.alsoPattern ? new RegExp(rule.alsoPattern, rule.flags ?? 'i') : null,
  }));
}

// A directory below the scanned root that is never scanned.
function skipDir(dir) {
  const parts = path.resolve(dir).split(path.sep);
  const name = parts[parts.length - 1];
  return SKIP_DIRS.has(name) || (JOB_SKIP.has(name) && parts[parts.length - 3] === '.showpiece');
}

function collect(target, out) {
  const stat = statSync(target);
  if (stat.isFile()) {
    if (EXTENSIONS.has(path.extname(target).toLowerCase()) && stat.size <= MAX_BYTES) out.push(target);
    return;
  }
  for (const entry of readdirSync(target, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
    const full = path.join(target, entry.name);
    if (entry.isDirectory()) {
      if (!skipDir(full)) collect(full, out);
    } else if (entry.isFile()) {
      collect(full, out);
    }
  }
}

function excerptAt(text, index) {
  const start = text.lastIndexOf('\n', index - 1) + 1;
  let end = text.indexOf('\n', index);
  if (end < 0) end = text.length;
  let line = text.slice(start, end);
  if (line.length > EXCERPT_MAX) {
    const from = Math.max(0, index - start - 60);
    line = line.slice(from, from + EXCERPT_MAX);
  }
  return line.replace(/\s+/g, ' ').trim().slice(0, EXCERPT_MAX);
}

// Returns the first match of a rule in a file, or null when the rule does not apply.
function firstHit(rule, text) {
  const matches = [...text.matchAll(rule.re)].filter((m) => m[0] !== '');
  if (matches.length === 0) return null;
  const min = rule.minCount ?? 1;
  if (rule.sameMatch) {
    const counts = new Map();
    for (const m of matches) counts.set(m[0].toLowerCase(), (counts.get(m[0].toLowerCase()) ?? 0) + 1);
    if (Math.max(...counts.values()) < min) return null;
  } else if (matches.length < min) {
    return null;
  }
  if (rule.alsoRe && !rule.alsoRe.test(text)) return null;
  return matches[0];
}

// One finding per rule per file, at the first match.
export function scan(paths, opts = {}) {
  const accepted = new Set(opts.accepted ?? []);
  const rules = loadCatalog().filter((r) => !accepted.has(r.id));
  const files = [];
  for (const p of paths) collect(p, files);
  const findings = [];
  const seen = new Set();
  for (const file of files) {
    if (seen.has(path.resolve(file))) continue;
    seen.add(path.resolve(file));
    const text = readFileSync(file, 'utf8');
    const ext = path.extname(file).toLowerCase();
    for (const rule of rules) {
      if (!rule.fileTypes.includes(ext)) continue;
      const m = firstHit(rule, text);
      if (!m) continue;
      const line = text.slice(0, m.index).split('\n').length;
      findings.push({ id: rule.id, generation: rule.generation, file, line, excerpt: excerptAt(text, m.index) });
    }
  }
  return findings;
}

function usage(msg) {
  process.stderr.write(`${msg}\nUsage: node slop-scan.mjs <path...> [--accepted id,id] [--json]\n`);
  return 2;
}

function main(argv) {
  const paths = [];
  let accepted = [];
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') json = true;
    else if (a === '--accepted') {
      if (i + 1 >= argv.length) return usage('--accepted needs a comma-separated list of ids');
      accepted = argv[++i].split(',').map((s) => s.trim()).filter(Boolean);
    } else if (a.startsWith('--')) return usage(`unknown option ${a}`);
    else paths.push(a);
  }
  if (paths.length === 0) return usage('give at least one file or folder');
  for (const p of paths) if (!existsSync(p)) return usage(`not found: ${p}`);
  const findings = scan(paths, { accepted });
  if (json) {
    process.stdout.write(`${JSON.stringify(findings, null, 2)}\n`);
  } else if (findings.length > 0) {
    const rules = new Map(loadCatalog().map((r) => [r.id, r]));
    for (const f of findings) process.stdout.write(`${f.file}:${f.line}  [${f.id}] ${f.excerpt}\n`);
    process.stdout.write('\n');
    for (const id of new Set(findings.map((f) => f.id))) process.stdout.write(`${id}: ${rules.get(id).why}\n`);
  }
  return findings.length > 0 ? 1 : 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  process.exitCode = main(process.argv.slice(2));
}
