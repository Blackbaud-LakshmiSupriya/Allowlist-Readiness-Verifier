import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

test('comment retains form snips plus the current run offer snips, and ignores stale offers', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'action-comment-'));
  try {
    const screenshots = Object.fromEntries(['classic', 'new-ui'].map((ui) => {
      const file = path.join(dir, `42-${ui}-action.png`);
      fs.writeFileSync(file, 'fixture');
      return [ui, file];
    }));
    const offers = Object.fromEntries(['classic', 'new-ui'].map((ui) => {
      const file = path.join(dir, `42-${ui}-action-offer.png`);
      fs.writeFileSync(file, 'fixture');
      return [ui, file];
    }));
    const byUi = Object.fromEntries(['classic', 'new-ui'].map((ui) => [ui, {
      record: 'Fixture record',
      outcome: 'PASS',
      payload: {
        results: [{ name: 'Screenshot: action-offer', status: 'INFO', data: { what: 'action-offer', file: offers[ui] } }],
      },
    }]));
    const resultsPath = path.join(dir, 'results.json');
    const verdictPath = path.join(dir, 'verdict.json');
    fs.writeFileSync(verdictPath, JSON.stringify({ storyId: 42, kind: 'action', verdict: 'VERIFIED', screenshots }));
    fs.writeFileSync(path.join(dir, 'resolve.json'), JSON.stringify({ kind: 'action', form: { id: 'form', formHeader: 'Edit fixture' } }));
    const render = (): ReturnType<typeof spawnSync> => {
      fs.writeFileSync(resultsPath, JSON.stringify({
        environment: { runToken: 'fixture' },
        stories: [{ storyId: 42, storyName: 'Edit fixture', componentType: 'Action', byUi }],
      }));
      return spawnSync(process.execPath, [
        '--require', require.resolve('tsx/cjs'), path.resolve(__dirname, '..', '..', 'readiness-verdict', 'src', 'post.ts'),
        '--story', '42', '--verdict', verdictPath, '--results', resultsPath, '--dry-run',
      ], { encoding: 'utf8' });
    };
    const first = render();
    assert.equal(first.status, 0, String(first.stderr));
    let html = fs.readFileSync(path.join(dir, 'comment.html'), 'utf8');
    for (const file of [...Object.values(screenshots), ...Object.values(offers)]) assert.ok(html.includes(path.basename(file)));
    assert.match(html, /Action before invocation/);

    fs.unlinkSync(offers.classic);
    const missing = render();
    assert.equal(missing.status, 1);
    assert.match(String(missing.stderr), /recorded action-offer screenshot not found/);

    for (const ui of Object.keys(byUi)) byUi[ui].payload.results = [];
    const legacy = render();
    assert.equal(legacy.status, 0, String(legacy.stderr));
    html = fs.readFileSync(path.join(dir, 'comment.html'), 'utf8');
    assert.doesNotMatch(html, /action-offer|Action before invocation/);
  } finally {
    for (const file of fs.readdirSync(dir)) fs.unlinkSync(path.join(dir, file));
    fs.rmdirSync(dir);
  }
});
