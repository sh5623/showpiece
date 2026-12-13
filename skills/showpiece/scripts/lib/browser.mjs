// Locates Playwright and turns missing-install problems into one readable paragraph.
// Lookup order: the user's project (process.cwd()), then this script's own resolution path.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';

function coded(code, message, cause) {
  const err = new Error(message, cause ? { cause } : undefined);
  err.code = code;
  return err;
}

function asModule(mod) {
  return mod && mod.chromium ? mod : mod && mod.default;
}

export async function loadPlaywright() {
  if (process.env.SHOWPIECE_FORCE_NO_PLAYWRIGHT === '1') {
    throw coded('NO_PLAYWRIGHT', 'Playwright is not installed.');
  }
  // 1) the user's project
  try {
    const req = createRequire(join(process.cwd(), 'noop.js'));
    const mod = asModule(await import(pathToFileURL(req.resolve('playwright')).href));
    if (mod) return mod;
  } catch { /* fall through to our own path */ }
  // 2) wherever this script resolves it from
  try {
    const mod = asModule(await import('playwright'));
    if (mod) return mod;
  } catch (cause) {
    throw coded('NO_PLAYWRIGHT', 'Playwright is not installed.', cause);
  }
  throw coded('NO_PLAYWRIGHT', 'Playwright is not installed.');
}

export async function launchChromium(pw) {
  try {
    return await pw.chromium.launch();
  } catch (cause) {
    if (/Executable doesn't exist|browserType\.launch.*install/is.test(String(cause && cause.message))) {
      throw coded('NO_BROWSER', 'The Chromium browser for Playwright is not installed.', cause);
    }
    throw cause;
  }
}

export function explain(err) {
  const code = err && err.code;
  if (code === 'NO_BROWSER') {
    return 'Playwright is installed but its Chromium browser is missing, so no screenshots or measurements can be taken. Install it with `npx playwright install chromium`, then run the command again. Nothing is installed automatically. Without a browser, report that the browser check could not be done and fall back to the reduced review.';
  }
  if (code === 'NO_PLAYWRIGHT') {
    return 'Playwright is not installed, so no screenshots or measurements can be taken. Install it in your project with `npm i -D playwright` and then `npx playwright install chromium`, then run the command again. Nothing is installed automatically. Without a browser, report that the browser check could not be done and fall back to the reduced review.';
  }
  return String((err && err.message) || err);
}
