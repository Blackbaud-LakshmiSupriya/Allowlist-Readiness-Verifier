/**
 * ADO PAT resolution, in priority order:
 *   1. ADO_PAT environment variable
 *   2. environment variable named by config.ado.patEnv
 *   3. config.ado.pat value (config.json is gitignored — still prefer the env var)
 * Sets process.env.ADO_PAT so the shared form-lifecycle-check ado helpers work unchanged.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';

export function resolveAdoPat(): string {
  if (!process.env.ADO_PAT) {
    const configPath = path.join(__dirname, '..', 'config.json');
    if (fs.existsSync(configPath)) {
      const ado = (JSON.parse(fs.readFileSync(configPath, 'utf8')).ado ?? {}) as {
        patEnv?: string;
        pat?: string;
      };
      const fromNamedEnv = ado.patEnv ? process.env[ado.patEnv] : undefined;
      process.env.ADO_PAT = fromNamedEnv || ado.pat || '';
    }
  }
  if (!process.env.ADO_PAT) {
    throw new Error('no ADO PAT — set the ADO_PAT env var, or ado.patEnv / ado.pat in config.json');
  }
  return process.env.ADO_PAT;
}
