import * as fs from 'node:fs';
import * as path from 'node:path';

/**
 * Configs written by src/tools/new-*-config.ts into `<configDir>/generated/` (git-ignored: they carry
 * local test data such as record ids). Each file exports one config; all are loaded, sorted by file name.
 */
export function loadGenerated<T>(configDir: string): T[] {
  const dir = path.join(configDir, 'generated');
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.ts'))
    .sort()
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    .flatMap((f) => Object.values(require(path.join(dir, f)) as Record<string, T>));
}
