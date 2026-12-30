// Prepare an anonymous review from two rendered concepts per condition.
// Only PNGs enter the renderer. Never give the judge the parent folder.
import { randomInt } from 'node:crypto';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { explain, launchChromium, loadPlaywright } from '../../skills/showpiece/scripts/lib/browser.mjs';
import { isMain } from '../../skills/showpiece/scripts/lib/is-main.mjs';

async function capture(job, concept, width, height) {
  const file = join(job, 'captures', 'concepts', concept, width + '.png');
  const png = await readFile(file);
  if (png.length < 24 || png.toString('hex', 0, 8) !== '89504e470d0a1a0a'
      || png.readUInt32BE(16) !== width || png.readUInt32BE(20) !== height) {
    throw new Error(`Expected a ${width}×${height} PNG at ${file}`);
  }
  return 'data:image/png;base64,' + png.toString('base64');
}

export async function pack(code, output, jobs) {
  if (!/^[A-Z]$/.test(code) || jobs.length < 2 || new Set(jobs.map((j) => resolve(j))).size !== jobs.length) {
    throw new Error('Use one uppercase letter and at least two distinct job folders.');
  }
  const items = [];
  for (const job of jobs) {
    for (const concept of ['a', 'b']) {
      items.push({
        job, concept,
        desk: await capture(job, concept, 1440, 900),
        phone: await capture(job, concept, 390, 844),
      });
    }
  }
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
  const browser = await launchChromium(await loadPlaywright());
  try {
    // Require a fresh destination so a stale packet or a scored key is never replaced.
    await mkdir(output, { mode: 0o700 });
    const review = join(output, 'review');
    await mkdir(review);
    const page = await browser.newPage({ viewport: { width: 1474, height: 760 } });
    const key = {};
    for (const [i, { job, concept, desk, phone }] of items.entries()) {
      const id = code + (i + 1);
      await page.setContent(`<style>body{margin:0}main{display:flex;align-items:start;gap:12px;background:#ccc}</style>
        <main><img width="1136" src="${desk}"><img width="326" src="${phone}"></main>`);
      await page.evaluate(() => Promise.all([...document.images].map((img) => img.decode())));
      await page.locator('main').screenshot({ path: join(review, id + '.png') });
      key[id] = { job, concept };
    }
    await writeFile(join(output, 'key.json'), JSON.stringify(key, null, 2) + '\n', { mode: 0o600 });
    await copyFile(new URL('./protocol.md', import.meta.url), join(review, 'protocol.md'));
    return review;
  } finally {
    await browser.close();
  }
}

if (isMain(import.meta.url)) {
  const [code, output, ...jobs] = process.argv.slice(2);
  if (!code || !output || jobs.length < 2) {
    console.error('usage: node evals/blind/pack.mjs <letter> <fresh-output-dir> <job-dir> <job-dir> ...');
    process.exitCode = 2;
  } else {
    try {
      console.log(await pack(code, output, jobs));
    } catch (err) {
      console.error(explain(err));
      process.exitCode = 1;
    }
  }
}
