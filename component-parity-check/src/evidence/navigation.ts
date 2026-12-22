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
}

function targetTab(root: El, tabId?: string): El | undefined {
  if (tabId) {
    const tabs = Array.from(root.getElementsByTagName('*')).filter((el) => el.localName === 'Tab' && el.getAttribute('ID')?.toLowerCase() === tabId.toLowerCase());
    if (tabs.length !== 1) throw new Error(`Expected one target tab ${tabId}, found ${tabs.length}`);
    return tabs[0];
  }
  for (const tab of childEls(childEl(root, 'Tabs'), 'Tab')) {
    const visible = (tab.hasAttribute('Visible') ? tab.getAttribute('Visible')! : 'true').replace(/^=/, '').replace(/\s/g, '').toLowerCase();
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

export function readPageRedirect(pageId: string, tabId?: string): RedirectTarget | undefined {
  const source = readPageDefinition(pageId);
  const redirect = declaredPageRedirect(source.root, tabId);
  if (!redirect) return undefined;
  const destination = readPageDefinition(redirect.pageId);
  const tab = targetTab(destination.root, redirect.tabId);
  if (!tab) return { pageId: redirect.pageId };
  const caption = resolveCaption(tab.getAttribute('Caption') ?? '', destination.file);
  if (!caption.caption || caption.caption.startsWith('=')) throw new Error('PageRedirect destination tab has an unresolved caption');
  return {
    pageId: redirect.pageId,
    tab: {
      id: tab.getAttribute('ID')!.toLowerCase(),
      caption: caption.dynamic ? new RegExp(`^${rx(caption.caption)}`) : caption.caption,
    },
  };
}

export async function assertRedirectLanding(
  driver: Pick<UiDriver, 'currentPageId' | 'urlHasTab' | 'isTabSelected'>,
  target: RedirectTarget,
): Promise<string> {
  if (driver.currentPageId() !== target.pageId) {
    throw new Error(`landed on ${driver.currentPageId()}, expected PageRedirect destination ${target.pageId}`);
  }
  if (target.tab && (!driver.urlHasTab(target.tab) || !(await driver.isTabSelected(target.tab)))) {
    throw new Error(`PageRedirect destination tab "${target.tab.caption}" (${target.tab.id}) is not selected in both the route and UI`);
  }
  return `${target.pageId}${target.tab ? `, tab "${target.tab.caption}"` : ''} (catalog PageRedirect)`;
}
