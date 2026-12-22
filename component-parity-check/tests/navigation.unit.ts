import assert from 'node:assert/strict';
import { test } from 'node:test';

import { DOMParser } from '@xmldom/xmldom';

import { compareUis as compareVerdictUis } from '../../form-lifecycle-check/src/report/compare';
import type { ChecklistPayload } from '../src/checklist';
import type { TabConfig, UiKind } from '../src/config/types';
import { assertRedirectLanding, declaredPageRedirect, declaredRedirectTarget } from '../src/evidence/navigation';
import type { CallSummary } from '../src/evidence/network';
import { compareUis } from '../src/report/compare';
import type { El } from '../src/tools/spec-files';

function page(tabs: string): El {
  const doc = new DOMParser().parseFromString(`<PageDefinitionSpec ID="destination"><Tabs>${tabs}</Tabs></PageDefinitionSpec>`, 'text/xml');
  assert.ok(doc.documentElement);
  return doc.documentElement;
}

test('an explicit nested target tab uses its own PageRedirect rather than another tab', () => {
  const root = page(`
    <Tab ID="default"><PageRedirect PageID="other-page" TabID="other-tab"/></Tab>
    <Tab ID="parent"><Tabs>
      <Tab ID="requested"><PageRedirect PageID="destination" TabID="mapped-tab"/></Tab>
    </Tabs></Tab>
  `);
  assert.deepEqual(declaredPageRedirect(root, 'requested'), { pageId: 'destination', tabId: 'mapped-tab' });
  assert.throws(() => declaredPageRedirect(root, 'missing'), /Expected one target tab/);
});

test('default navigation skips the non-webshell tab and resolves the declared webshell destination', () => {
  const root = page(`
    <Tab ID="legacy" Visible="=Not Globals.isWebshell"><PageRedirect PageID="wrong-page"/></Tab>
    <Tab ID="current" Visible="=Globals.isWebshell"><PageRedirect PageID="destination" TabID="mapped-tab"/></Tab>
  `);
  assert.deepEqual(declaredPageRedirect(root), { pageId: 'destination', tabId: 'mapped-tab' });
  assert.equal(declaredPageRedirect(page('<Tab ID="plain"/>')), undefined);
});

test('unknown default-tab visibility and ID mappers cannot silently authorize a redirect', () => {
  assert.throws(() => declaredPageRedirect(page(`
    <Tab ID="conditional" Visible="=Fields!ISORG"><PageRedirect PageID="destination"/></Tab>
    <Tab ID="fallback"><PageRedirect PageID="other-page"/></Tab>
  `)), /Cannot resolve the default target tab/);
  assert.throws(() => declaredPageRedirect(page('<Tab ID="mapped"><PageRedirect PageID="destination" IDMapperID="mapper"/></Tab>')), /IDMapper/);
});

const target = { pageId: 'destination', tab: { id: 'mapped-tab', caption: 'Mapped tab' } };
const driver = {
  currentPageId: () => 'destination',
  urlHasTab: (tab: TabConfig) => tab.id === 'mapped-tab',
  isTabSelected: async (tab: TabConfig) => tab.id === 'mapped-tab' && tab.caption === 'Mapped tab',
};

test('redirect targets follow only sole children with unconditional or inherited visibility', () => {
  const root = page(`
    <Tab ID="parent" Caption="Parent" Visible="=Fields!ISORG"><Tabs>
      <Tab ID="child" Caption="Child" Visible="=Fields!ISORG"/>
    </Tabs></Tab>
  `);
  assert.deepEqual(declaredRedirectTarget(root, 'fixture.xml', 'parent'), {
    pageId: 'destination',
    tab: { id: 'parent', caption: 'Parent' },
    defaultTabs: [{ id: 'child', caption: 'Child' }],
  });
  assert.deepEqual(declaredRedirectTarget(root, 'fixture.xml', 'child'), {
    pageId: 'destination',
    tab: { id: 'child', caption: 'Child' },
  });
  assert.deepEqual(declaredRedirectTarget(page(`
    <Tab ID="parent" Caption="Parent"><Tabs>
      <Tab ID="legacy" Caption="Legacy" Visible="=Not Globals.isWebshell"/>
      <Tab ID="child" Caption="Child"/>
    </Tabs></Tab>
  `), 'fixture.xml', 'parent').defaultTabs, [{ id: 'child', caption: 'Child' }]);
  for (const children of [
    '<Tab ID="child" Caption="Child"/><Tab ID="other" Caption="Other"/>',
    '<Tab ID="child" Caption="Child" Visible="=Fields!OTHER"/>',
    '<Tab ID="child" Caption="Child" Visible="false"/>',
  ]) {
    const target = declaredRedirectTarget(page(`<Tab ID="parent" Caption="Parent"><Tabs>${children}</Tabs></Tab>`), 'fixture.xml', 'parent');
    assert.equal(target.defaultTabs, undefined);
  }
});

test('redirect validation requires the exact declared destination and selected tab', async () => {
  assert.match(await assertRedirectLanding(driver, target), /catalog PageRedirect/);
  await assert.rejects(assertRedirectLanding({ ...driver, currentPageId: () => 'wrong-page' }, target), /expected PageRedirect destination/);
  await assert.rejects(assertRedirectLanding({ ...driver, urlHasTab: () => false }, target), /is not selected/);
  await assert.rejects(assertRedirectLanding({ ...driver, isTabSelected: async () => false }, target), /is not selected/);
});

function call(pageId: string, tabId?: string, context = 'context'): CallSummary {
  return {
    service: 'WebShellService',
    action: 'getPage',
    method: 'GET',
    status: 200,
    ids: { pageid: pageId, contextrecordid: context, ...(tabId ? { tabid: tabId } : {}) },
  };
}

function payload(ui: UiKind, calls: CallSummary[]): ChecklistPayload {
  return {
    meta: {
      feature: 'navigation',
      featureTitle: 'Navigation',
      storyId: 1,
      storyName: 'Navigation',
      componentType: 'Action',
      componentId: 'action',
      ui,
      record: 'context',
    },
    results: [{ name: 'Invoke: service calls', status: 'INFO', data: { phase: 'Invoke', calls } }],
    outcome: 'PASS',
    durationMs: 0,
  };
}

test('navigation request comparison pairs both redirect hops independently of request order', () => {
  for (const compare of [compareUis, compareVerdictUis]) {
    const rows = compare(
      payload('classic', [call('source'), call('destination', 'mapped-tab')]),
      payload('new-ui', [call('destination', 'mapped-tab'), call('source')]),
    ).filter((row) => row.aspect.endsWith(' ids'));
    assert.equal(rows.length, 2);
    assert.ok(rows.every((row) => row.status === 'MATCH'));
  }
});

test('navigation request comparison still fails real page, tab and context differences', () => {
  for (const compare of [compareUis, compareVerdictUis]) {
    for (const other of [call('wrong-page', 'mapped-tab'), call('destination', 'wrong-tab'), call('destination', 'mapped-tab', 'wrong-context')]) {
      const rows = compare(payload('classic', [call('destination', 'mapped-tab')]), payload('new-ui', [other]));
      assert.ok(rows.some((row) => row.aspect.endsWith(' ids') && row.status === 'DIFF'));
    }
  }
});
