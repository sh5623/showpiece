#!/usr/bin/env node
// Materialize the approved roles without asking a model to reproduce the preview.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { boardInputs, checkConcepts } from './concepts-check.mjs';
import { mixedSource } from './lib/mix.mjs';
import { isMain } from './lib/is-main.mjs';
import { scan } from './slop-scan.mjs';
import { fingerprint } from './lib/behavior-plan.mjs';

export function materialize(job, recipe, out = join(job, 'chosen')) {
  const { concepts, sources, presets, fixed, revision, behavior } = boardInputs(job, true, recipe?.fixedAxes);
  const check = checkConcepts(job, { ready: true, fixedAxes: fixed, extend: concepts.length === 1 });
  if (!check.ok) throw new Error(check.problems.join('\n'));
  if (recipe?.revision !== revision) throw new Error('Board changed. Regenerate the board and confirm a fresh selection.');
  const [base, type, palette] = ['base', 'type', 'palette'].map((key) => {
    const index = concepts.findIndex((c) => c.dir === recipe[key]);
    if (index === -1 || !presets[index]) throw new Error('No live theme for ' + key + '. Request a manual redraw.');
    return index;
  });
  if ((fixed.includes('typeVoice') && type !== base) || (fixed.includes('colorAnchor') && palette !== base)) {
    throw new Error('Selection changes a locked axis.');
  }
  const picked = concepts[base].data;
  const typography = concepts[type].data;
  const colors = concepts[palette].data;
  const html = mixedSource(sources[base], presets[type], presets[palette]);
  const mix = { base: picked.id, type: typography.id, palette: colors.id, revision, source: fingerprint(html) };
  if (behavior) mix.behavior = fingerprint(JSON.stringify(behavior));
  const meta = {
    ...picked, fonts: typography.fonts, colors: colors.colors, mix,
    axes: { ...picked.axes, typeVoice: typography.axes.typeVoice, colorAnchor: colors.axes.colorAnchor },
  };
  // Never replace a previous pick, including a symlink or partial destination.
  mkdirSync(out);
  try {
    writeFileSync(join(out, 'index.html'), html);
    meta.commonPatterns = [...new Set(scan([out]).map((finding) => finding.id))];
    writeFileSync(join(out, 'concept.json'), JSON.stringify(meta, null, 2) + '\n');
    writeFileSync(join(out, 'mix.json'), JSON.stringify(mix, null, 2) + '\n');
  } catch (err) {
    rmSync(out, { recursive: true, force: true });
    throw err;
  }
  return join(out, 'index.html');
}

if (isMain(import.meta.url)) {
  const [job, recipe, output] = process.argv.slice(2);
  if (!job || !recipe || process.argv.length > 5) {
    console.error('usage: node mix.mjs <jobDir> <selection.json> [newOutputDir]');
    process.exitCode = 2;
  } else {
    try {
      console.log(materialize(resolve(job), JSON.parse(readFileSync(recipe, 'utf8')), output && resolve(output)));
    } catch (err) {
      console.error(err.message);
      process.exitCode = 1;
    }
  }
}
