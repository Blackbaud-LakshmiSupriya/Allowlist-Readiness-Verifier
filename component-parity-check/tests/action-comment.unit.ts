import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { renderComment } from '../../readiness-evidence-poster/src/templates';

test('comment puts action snips under Classic vs SKY UX, forms under After click, and findings in one table', () => {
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
    const finding = { area: 'Country marker', classic: 'The classic marker is absent.', skyux: 'The SKY UX marker is present.', severity: 'minor', graphical: true };
    const graphicalBlocker = `graphical parity difference — ${finding.area}: classic: ${finding.classic} · SKY UX: ${finding.skyux} (visual parity policy)`;
    const unmatchedBlocker = 'graphical parity difference — Another area: no matching detailed finding';
    fs.writeFileSync(verdictPath, JSON.stringify({
      storyId: 42, kind: 'action', verdict: 'FAILED', screenshots,
      blockers: [graphicalBlocker, unmatchedBlocker, 'A server request failed'],
    }));
    fs.writeFileSync(path.join(dir, 'findings.json'), JSON.stringify([finding]));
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
    assert.doesNotMatch(html, /Action before invocation/);
    const imageNames = [...html.matchAll(/<img src="([^"]+)"/g)].map((match) => path.basename(match[1]));
    assert.deepEqual(imageNames, [...Object.values(offers), ...Object.values(screenshots)].map((file) => path.basename(file)));
    assert.ok(html.indexOf('<h4>Classic vs SKY UX') > html.indexOf('<h4>Summary'));
    assert.ok(html.indexOf('<h4>Classic vs SKY UX') < html.indexOf('<h4>How to get there'));
    assert.ok(html.indexOf('<h4>After click') > html.indexOf('<h4>Parity findings'));
    assert.ok(html.indexOf(path.basename(offers['new-ui'])) < html.indexOf('<h4>How to get there'));
    assert.ok(html.indexOf(path.basename(screenshots.classic)) > html.indexOf('<h4>After click'));
    assert.equal(html.split(finding.classic).length - 1, 1);
    assert.equal(html.split(finding.skyux).length - 1, 1);
    assert.equal(html.split('<h4>Parity findings').length - 1, 1);
    assert.doesNotMatch(html, /graphical parity blocker\(s\)|detailed once in Parity findings/);
    assert.ok(html.includes(unmatchedBlocker));
    assert.ok(html.includes('A server request failed'));

    fs.writeFileSync(verdictPath, JSON.stringify({
      storyId: 42, kind: 'action', verdict: 'FAILED', screenshots, blockers: [graphicalBlocker],
    }));
    const graphicalOnly = render();
    assert.equal(graphicalOnly.status, 0, String(graphicalOnly.stderr));
    html = fs.readFileSync(path.join(dir, 'comment.html'), 'utf8');
    assert.match(html, /Verdict: FAILED/);
    assert.doesNotMatch(html, /Blockers:|<ul><\/ul>|graphical parity blocker\(s\)/);
    assert.equal(html.split(finding.classic).length - 1, 1);

    fs.unlinkSync(offers.classic);
    const missing = render();
    assert.equal(missing.status, 1);
    assert.match(String(missing.stderr), /recorded action-offer screenshot not found/);

    byUi.classic.payload.results = [];
    const partial = render();
    assert.equal(partial.status, 0, String(partial.stderr));
    html = fs.readFileSync(path.join(dir, 'comment.html'), 'utf8');
    assert.match(html, /Not captured/);
    assert.doesNotMatch(html, /src=""/);
    assert.equal([...html.matchAll(/<img src=/g)].length, 3);

    for (const ui of Object.keys(byUi)) byUi[ui].payload.results = [];
    const legacy = render();
    assert.equal(legacy.status, 0, String(legacy.stderr));
    html = fs.readFileSync(path.join(dir, 'comment.html'), 'utf8');
    assert.doesNotMatch(html, /action-offer|Action before invocation|After click/);
    assert.equal([...html.matchAll(/<img src=/g)].length, 2);
    assert.ok(html.indexOf('<h4>Classic vs SKY UX') > html.indexOf('<h4>Parity findings'));
  } finally {
    for (const file of fs.readdirSync(dir)) fs.unlinkSync(path.join(dir, file));
    fs.rmdirSync(dir);
  }
});

test('shared templates retain inline snips by default and support moving them after findings', () => {
  for (const specType of ['action', 'form', 'section', 'tab'] as const) {
    const manifest = {
      specType, name: 'Fixture', record: null, navClassic: ['Open fixture'], navSkyux: ['Open fixture'],
      findings: [{ area: 'Fixture difference', classic: 'Classic value', skyux: 'SKY UX value' }],
    };
    const inline = renderComment(manifest, 'classic.png', 'skyux.png');
    assert.ok(inline.indexOf('<h4>Classic vs SKY UX') < inline.indexOf('<h4>How to get there'), specType);
    const atEnd = renderComment(manifest, 'classic.png', 'skyux.png', true);
    assert.ok(atEnd.indexOf('<h4>Classic vs SKY UX') > atEnd.indexOf('<h4>Parity findings'), specType);
    assert.equal([...atEnd.matchAll(/<img src=/g)].length, 2);
  }
});
