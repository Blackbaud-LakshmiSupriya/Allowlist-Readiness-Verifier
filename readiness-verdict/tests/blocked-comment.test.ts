import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { randomInt } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

import { renderDataBlockedComment } from '../src/blocked-comment';

const resolved = { storyId: 42, guid: '6e8edfc0-2222-4444-8888-222222222222', kind: 'action' };
const report = {
  storyId: 42,
  guid: '6E8EDFC0-2222-4444-8888-222222222222',
  checkedAt: '2026-12-23T00:00:00Z',
  reason: 'No eligible record was found; <module> is unavailable.',
  manualSteps: ['Open & select an eligible record.'],
};

test('a blocked-data comment states that neither UI was tested and escapes reported text', () => {
  const html = renderDataBlockedComment(42, resolved, report);
  assert.match(html, /Not tested — local test data blocked/);
  assert.match(html, /For this attempt, Classic and SKY UX were not run; readiness has not been determined/);
  assert.match(html, /&lt;module&gt;/);
  assert.match(html, /Open &amp; select an eligible record/);
  assert.doesNotMatch(html, /<img|VERIFIED|<module>/);
});

test('a blocked-data comment rejects mismatched or incomplete forge records', () => {
  assert.throws(() => renderDataBlockedComment(43, resolved, report), /requested story/);
  assert.throws(() => renderDataBlockedComment(42, { ...resolved, kind: 'unsupported' }, report), /supported resolved component/);
  assert.throws(() => renderDataBlockedComment(42, resolved, { ...report, guid: 'other' }), /component GUID/);
  assert.throws(() => renderDataBlockedComment(42, resolved, { ...report, checkedAt: 'bad' }), /check time/);
  assert.throws(() => renderDataBlockedComment(42, resolved, { ...report, reason: ' ' }), /data blocker/);
  assert.throws(() => renderDataBlockedComment(42, resolved, { ...report, manualSteps: [''] }), /manual steps/);
});

test('the blocked-data CLI previews without verdicts and rejects stale checks', () => {
  const root = path.resolve(__dirname, '..');
  const story = randomInt(1000000000, 2000000000);
  const dir = path.join(root, 'runs', String(story));
  fs.mkdirSync(dir);
  const resolveFile = path.join(dir, 'resolve.json');
  const reportFile = path.join(dir, 'data-blocked.json');
  const previewFile = path.join(dir, 'data-blocked-comment.html');
  const verdictFile = path.join(dir, 'verdict.json');
  const cli = path.join(root, 'src', 'post.ts');
  const tsx = require.resolve('tsx/cjs', { paths: [path.join(root, '..', 'component-parity-check')] });
  const run = () => spawnSync(process.execPath, [
    '--require', tsx, cli, '--story', String(story), '--data-blocked', '--dry-run',
  ], { encoding: 'utf8' });
  try {
    fs.writeFileSync(resolveFile, JSON.stringify({ ...resolved, storyId: story }));
    fs.writeFileSync(reportFile, JSON.stringify({ ...report, storyId: story, checkedAt: new Date().toISOString() }));
    const preview = run();
    assert.equal(preview.status, 0, preview.stderr);
    const html = fs.readFileSync(previewFile, 'utf8');
    assert.match(html, /Not tested — local test data blocked/);
    assert.doesNotMatch(html, /VERIFIED|<img/);
    fs.writeFileSync(reportFile, JSON.stringify({ ...report, storyId: story, checkedAt: '2000-01-01T00:00:00Z' }));
    const stale = run();
    assert.equal(stale.status, 1);
    assert.match(stale.stderr, /predates resolve.json/);

    fs.writeFileSync(verdictFile, JSON.stringify({
      storyId: story,
      verdict: 'NOT_VERIFIED',
      blockers: ['manual screenshot parity review is missing'],
    }));
    const unreviewed = spawnSync(process.execPath, [
      '--require', tsx, cli, '--story', String(story),
    ], { encoding: 'utf8' });
    assert.equal(unreviewed.status, 1);
    assert.match(unreviewed.stderr, /manual screenshot review is missing or invalid/);
  } finally {
    for (const file of [resolveFile, reportFile, previewFile, verdictFile]) if (fs.existsSync(file)) fs.unlinkSync(file);
    fs.rmdirSync(dir);
  }
});
