import type { TabConfig } from '../config/types';
import { rx, type UiDriver } from '../drivers/driver';
import { childEl, childEls, readPageDefinition, resolveCaption, type El } from '../tools/spec-files';

interface RedirectIds {
  pageId: string;
  tabId?: string;
}

export interface RedirectTarget {
  pageId: string;
  tab?: TabConfig;
  defaultTabs?: TabConfig[];
}

function tabVisibility(tab: El): string {
  return (tab.hasAttribute('Visible') ? tab.getAttribute('Visible')! : 'true').replace(/^=/, '').replace(/\s/g, '').toLowerCase();
}

function targetTab(root: El, tabId?: string): El | undefined {
  if (tabId) {
    const tabs = Array.from(root.getElementsByTagName('*')).filter((el) => el.localName === 'Tab' && el.getAttribute('ID')?.toLowerCase() === tabId.toLowerCase());
    if (tabs.length !== 1) throw new Error(`Expected one target tab ${tabId}, found ${tabs.length}`);
    return tabs[0];
  }
  for (const tab of childEls(childEl(root, 'Tabs'), 'Tab')) {
    const visible = tabVisibility(tab);
    if (visible === 'true' || visible === 'globals.iswebshell') return tab;
    if (visible !== 'false' && visible !== 'notglobals.iswebshell') {
      throw new Error(`Cannot resolve the default target tab from Visible="${tab.getAttribute('Visible')}"`);
    }
  }
  return undefined;
}

export function declaredPageRedirect(root: El, tabId?: string): RedirectIds | undefined {
  const tab = targetTab(root, tabId);
  const redirect = tab ? childEl(tab, 'PageRedirect') : undefined;
  if (!redirect) return undefined;
  if (redirect.getAttribute('IDMapperID')) throw new Error('PageRedirect uses an IDMapper; its destination record cannot be verified');
  const pageId = redirect.getAttribute('PageID')?.toLowerCase();
  if (!pageId) throw new Error('PageRedirect has no destination PageID');
  return { pageId, tabId: redirect.getAttribute('TabID')?.toLowerCase() || undefined };
}

function tabConfig(tab: El, file: string): TabConfig {
  const caption = resolveCaption(tab.getAttribute('Caption') ?? '', file);
  if (!caption.caption || caption.caption.startsWith('=')) throw new Error('PageRedirect destination tab has an unresolved caption');
  const id = tab.getAttribute('ID')?.toLowerCase();
  if (!id) throw new Error('PageRedirect destination tab has no ID');
  return {
    id,
    caption: caption.dynamic ? new RegExp(`^${rx(caption.caption)}`) : caption.caption,
  };
}

function soleWebshellChild(parent: El): El | undefined {
  const children = childEls(childEl(parent, 'Tabs'), 'Tab').filter((tab) => !['false', 'notglobals.iswebshell'].includes(tabVisibility(tab)));
  if (children.length !== 1) return undefined;
  const child = children[0];
  const visible = tabVisibility(child);
  return visible === 'true' || visible === 'globals.iswebshell'
    || (/^(?:page\.)?fields![a-z_]\w*$/.test(visible) && visible === tabVisibility(parent))
    ? child : undefined;
}

export function declaredRedirectTarget(root: El, file: string, tabId?: string): RedirectTarget {
  const pageId = root.getAttribute('ID')?.toLowerCase();
  if (!pageId) throw new Error('PageRedirect destination page has no ID');
  const tab = targetTab(root, tabId);
  if (!tab) return { pageId };
  const defaultTabs: TabConfig[] = [];
  let node = tab;
  for (;;) {
    const child = soleWebshellChild(node);
    if (!child) break;
    defaultTabs.push(tabConfig(child, file));
    node = child;
  }
  return {
    pageId,
    tab: tabConfig(tab, file),
    ...(defaultTabs.length ? { defaultTabs } : {}),
  };
}

export function readPageRedirect(pageId: string, tabId?: string): RedirectTarget | undefined {
  const source = readPageDefinition(pageId);
  const redirect = declaredPageRedirect(source.root, tabId);
  if (!redirect) return undefined;
  const destination = readPageDefinition(redirect.pageId);
  return declaredRedirectTarget(destination.root, destination.file, redirect.tabId);
}

export async function assertRedirectLanding(
  driver: Pick<UiDriver, 'currentPageId' | 'urlHasTab' | 'isTabSelected'>,
  target: RedirectTarget,
): Promise<string> {
  if (driver.currentPageId() !== target.pageId) {
    throw new Error(`landed on ${driver.currentPageId()}, expected PageRedirect destination ${target.pageId}`);
  }
  if (target.tab) {
    const requested = target.tab;
    const fail = () => new Error(`PageRedirect destination tab "${requested.caption}" (${requested.id}) is not selected in both the route and UI`);
    const routeTabs = [requested, ...(target.defaultTabs ?? [])];
    const index = routeTabs.findIndex((tab) => driver.urlHasTab(tab));
    if (index < 0) throw fail();
    if (!(await driver.isTabSelected(routeTabs[index]))) throw fail();
  }
  return `${target.pageId}${target.tab ? `, tab "${target.tab.caption}"` : ''} (catalog PageRedirect)`;
}
