import * as path from 'node:path';

/**
 * Where a run writes its three output folders.
 *
 * OUT_DIR (absolute, e.g. readiness-verdict\runs\<story>) consolidates everything under ONE folder:
 *   <OUT_DIR>\results, <OUT_DIR>\test-results, <OUT_DIR>\playwright-report
 * Without it, the classic sibling folders with OUT_SUFFIX apply (standalone / parallel runs):
 *   results-<suffix>\, test-results-<suffix>\, playwright-report-<suffix>\
 */
export function outPath(kind: 'results' | 'test-results' | 'playwright-report'): string {
  if (process.env.OUT_DIR) return path.join(process.env.OUT_DIR, kind);
  return path.resolve(`${kind}${process.env.OUT_SUFFIX ? `-${process.env.OUT_SUFFIX}` : ''}`);
}
