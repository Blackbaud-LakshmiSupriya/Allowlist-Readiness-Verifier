/**
 * Environment settings for the CRM under test. Defaults are the LOCAL developer CRM (IIS site MAIN, database
 * BBInfinity, SKY UX hosted shell in dev mode); UAT 5740ux values are documented in form-lifecycle-check/src/env.ts.
 * Override any value with an environment variable — never hardcode credentials here
 * (auth is handled via Playwright storageState in .auth/state.json).
 */
export interface CrmEnvironment {
  /** e.g. https://crm5740ux.nxt.blackbaud-test.com/5740ux */
  classicBaseUrl: string;
  /** e.g. 5740ux */
  classicDatabaseName: string;
  /** e.g. https://app.blackbaud.com/infinity/ecrm */
  newUiBaseUrl: string;
  /** e.g. t-NAN3JMC3rkCLUbzZyHNnPQ */
  envId: string;
  /** e.g. ecrmsky */
  svcId: string;
}

export const env: CrmEnvironment = {
  classicBaseUrl:
    process.env.CRM_CLASSIC_URL ?? 'https://localhost/MAIN',
  classicDatabaseName: process.env.CRM_CLASSIC_DB ?? 'BBInfinity',
  newUiBaseUrl: process.env.CRM_NEWUI_URL ?? 'https://app.blackbaud.com/infinity/ecrm',
  envId: process.env.CRM_ENVID ?? 't--i078WBgtkqAVpbTaGFVng',
  svcId: process.env.CRM_SVCID ?? 'ecrmsky',
};

export const AUTH_STATE_PATH = '.auth/state.json';

/** True when the classic webshell under test is a local IIS site (self-signed certificate, local database). */
export function isLocalClassic(): boolean {
  return /^https:\/\/(localhost|127\.0\.0\.1)\b/i.test(env.classicBaseUrl);
}

export function classicRecordUrl(pageId: string, recordId: string, tabId?: string): string {
  // An empty recordId is a page that opens without a record (no ContextRecordType, e.g. an admin page).
  const hash = `#pageType=p&pageId=${pageId}${recordId ? `&recordId=${recordId}` : ''}${tabId ? `&tabId=${tabId}` : ''}`;
  return `${env.classicBaseUrl}/webui/webshellpage.aspx?databaseName=${env.classicDatabaseName}${hash}`;
}

export function classicHomeUrl(): string {
  return `${env.classicBaseUrl}/webui/webshellpage.aspx?databaseName=${env.classicDatabaseName}`;
}

export function newUiRecordUrl(pageId: string, recordId: string, tabId?: string): string {
  const tab = tabId ? `&${pageId}-active-tab=${tabId}` : '';
  // An empty recordId is a page that opens without a record (no ContextRecordType, e.g. an admin page).
  return `${env.newUiBaseUrl}/pages/${pageId}${recordId ? `/records/${recordId}` : ''}?envid=${env.envId}&svcid=${env.svcId}${tab}`;
}

export function classicFunctionalAreaUrl(faId: string): string {
  return `${classicHomeUrl()}#pageType=fa&faId=${faId}`;
}

/** SKY UX functional area route: areas/:faId (functional-areas/routes.ts). */
export function newUiFunctionalAreaUrl(faId: string): string {
  return `${env.newUiBaseUrl}/areas/${faId}?envid=${env.envId}&svcid=${env.svcId}`;
}
