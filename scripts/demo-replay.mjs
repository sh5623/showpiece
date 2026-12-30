// Exercise the whole decision in a fresh directory. Leave both reports available for inspection.
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { runBehavior } from '../skills/showpiece/scripts/behavior.mjs';
import { materialize } from '../skills/showpiece/scripts/mix.mjs';
import { proof } from '../skills/showpiece/scripts/proof.mjs';
import { explain } from '../skills/showpiece/scripts/lib/browser.mjs';

const root = mkdtempSync(join(tmpdir(), 'showpiece-sling-'));
const read = (filename) => readFileSync(join(root, filename), 'utf8');
const url = (file) => pathToFileURL(join(root, file)).href;
async function check(status, page) {
  const result = await runBehavior(page ? 'verify' : 'record', root, page && url(page));
  console.log(result.status, pathToFileURL(result.summary).href);
  if (status !== result.status) throw new Error('Expected ' + status + '. Inspect the report above.');
  return result;
}
try {
  cpSync(fileURLToPath(new URL('../examples/sling/', import.meta.url)), root, { recursive: true });
  const review = await proof(root);
  console.log('Compare states', pathToFileURL(review.file).href);
  if (review.runs.some((run) => run.status !== 'matched')) throw new Error('Inspect the proposed designs before recording.');
  materialize(root, JSON.parse(read('selection.json')));
  console.log('Board', url('concepts/index.html'));
  console.log('Selection', url('chosen/index.html'));
  await check('recorded');
  await check('preserved', 'implementation.html');
  // The stock label is still correct, but adding an unavailable variant is now possible.
  writeFileSync(join(root, 'broken.html'), read('implementation.html').replace('unavailable || !!state.added', '!!state.added'));
  const bad = await check('different', 'broken.html');
  const deltas = bad.results.filter((r) => r.status === 'different');
  if (deltas.length !== 2 || bad.results.some((r) => r.status === 'unverified') ||
      !deltas.every((r) => r.check === 'disabled' && r.expected === true && r.actual === false)) {
    throw new Error('The demo did not isolate the intended regression.');
  }
  console.log('Both widths caught the enabled Add button for the sold-out item.');
} catch (error) {
  console.error(explain(error));
  process.exitCode = 1;
}
