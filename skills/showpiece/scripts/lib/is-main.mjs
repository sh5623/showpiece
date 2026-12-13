// True when the module that calls this is the script node was started with.
// Node loads the main module from its real path, so compare real paths: run through a symlink
// (a linked skill folder, or macOS /var -> /private/var), a plain URL comparison is false and the CLI
// would exit 0 without doing anything.
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export function isMain(moduleUrl, argv1 = process.argv[1]) {
  if (!argv1) return false;
  try {
    return realpathSync(argv1) === realpathSync(fileURLToPath(moduleUrl));
  } catch {
    return false;
  }
}
