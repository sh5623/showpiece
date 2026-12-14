// Locates Playwright and turns missing-install problems into one readable paragraph.
// Lookup order: the user's project (process.cwd()), first its own playwright, then the playwright its @playwright/test
// depends on, then @playwright/test itself; after that, wherever this script resolves playwright from.
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

// The version of the package each loaded Playwright came from, so that a missing browser can be named exactly.
const versions = new WeakMap();

function coded(code, message, cause) {
  const err = new Error(message, cause ? { cause } : undefined);
  err.code = code;
  return err;
}

function asModule(mod) {
  return mod && mod.chromium ? mod : mod && mod.default;
}

// The version in the nearest package.json above a resolved entry file that names its package, or undefined.
function packageVersion(entry) {
  let dir = dirname(entry);
  while (true) {
    const file = join(dir, 'package.json');
    if (existsSync(file)) {
      try {
        const pkg = JSON.parse(readFileSync(file, 'utf8'));
        if (typeof pkg.name === 'string' && typeof pkg.version === 'string') return /^[0-9A-Za-z.+-]+$/.test(pkg.version) ? pkg.version : undefined;
      } catch {
        return undefined;
      }
    }
    const up = dirname(dir);
    if (up === dir) return undefined;
    dir = up;
  }
}

// Entry files that may hold Playwright, best first. A project that depends only on @playwright/test has playwright
// too, but pnpm keeps that package out of the project's own node_modules, so it is resolved from @playwright/test.
function entries(projectDir) {
  const out = [];
  const add = (req, id) => {
    try {
      out.push(req.resolve(id));
    } catch {
      /* not installed there */
    }
  };
  const project = createRequire(join(projectDir, 'noop.js'));
  add(project, 'playwright');
  try {
    const testEntry = project.resolve('@playwright/test');
    add(createRequire(testEntry), 'playwright');
    out.push(testEntry);
  } catch {
    /* the project has no @playwright/test */
  }
  add(createRequire(import.meta.url), 'playwright');
  return [...new Set(out)];
}

export async function loadPlaywright({ projectDir = process.cwd() } = {}) {
  if (process.env.SHOWPIECE_FORCE_NO_PLAYWRIGHT === '1') {
    throw coded('NO_PLAYWRIGHT', 'Playwright is not installed.');
  }
  let lastCause;
  for (const entry of entries(projectDir)) {
    try {
      const mod = asModule(await import(pathToFileURL(entry).href));
      if (mod) {
        versions.set(mod, packageVersion(entry));
        return mod;
      }
    } catch (cause) {
      lastCause = cause;
    }
  }
  throw coded('NO_PLAYWRIGHT', 'Playwright is not installed.', lastCause);
}

export async function launchChromium(pw) {
  try {
    return await pw.chromium.launch();
  } catch (cause) {
    if (/Executable doesn't exist|browserType\.launch.*install/is.test(String(cause && cause.message))) {
      const err = coded('NO_BROWSER', 'The Chromium browser for Playwright is not installed.', cause);
      err.version = versions.get(pw);
      throw err;
    }
    throw cause;
  }
}

export function explain(err) {
  const code = err && err.code;
  if (code === 'NO_BROWSER') {
    // The browser has to match the Playwright that was loaded, which may not be the one npx would find in the project.
    const install = err.version ? 'npx playwright@' + err.version + ' install chromium' : 'npx playwright install chromium';
    return 'Playwright is installed but its Chromium browser is missing, so no screenshots or measurements can be taken. Install it with `' + install + '`, then run the command again. Nothing is installed automatically. Without a browser, report that the browser check could not be done and fall back to the reduced review.';
  }
  if (code === 'NO_PLAYWRIGHT') {
    return 'Playwright is not installed, so no screenshots or measurements can be taken. Install it in your project with `npm i -D playwright` and then `npx playwright install chromium`, then run the command again. Nothing is installed automatically. Without a browser, report that the browser check could not be done and fall back to the reduced review.';
  }
  return String((err && err.message) || err);
}
