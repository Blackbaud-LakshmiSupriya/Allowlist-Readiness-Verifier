import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';

import { chromium, type Browser } from '@playwright/test';

import { legacyVisibility, parseActionContext } from '../../form-lifecycle-check/src/tools/spec-index';
import type { TabConfig } from '../src/config/types';
import { ClassicDriver } from '../src/drivers/classic';
import { NewUiDriver } from '../src/drivers/newui';
import { assertRedirectLanding } from '../src/evidence/navigation';

let browser: Browser;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', args: ['--do-not-de-elevate'] });
});
after(async () => browser?.close());

test('classic scopes prefix page actions to their declared explorer group', async () => {
  const page = await browser.newPage();
  try {
    await page.setContent(`
      <nav><a href="#functional-area" id="global-menu">Volunteers</a></nav>
      <div class="x-panel">
        <div class="x-panel-header"><span class="x-panel-header-text">More information</span></div>
        <div class="x-panel-body"><a href="#other-group" id="other-action">Volunteer details</a></div>
      </div>
      <div class="x-panel">
        <div class="x-panel-header"><span class="x-panel-header-text">View as</span></div>
        <div class="x-panel-body"><a href="#record" id="record-action">Volunteer</a></div>
      </div>
    `);
    const driver = new ClassicDriver(page);
    assert.equal(await (await driver.pageAction('View as', /^Volunteer/i)).getAttribute('id'), 'record-action');
    assert.equal(await (await driver.pageAction('More information', /^Volunteer/i)).getAttribute('id'), 'other-action');
    assert.equal(await (await driver.pageAction('Reports', /^Volunteer/i)).count(), 0);
    assert.equal(await driver.functionalAreaTask('Volunteers').getAttribute('id'), 'global-menu');
  } finally {
    await page.close();
  }
});

test('SKY UX verifies a selected nested tab when its group has the same caption', async () => {
  const page = await browser.newPage();
  try {
    await page.setContent(`
      <button role="tab" aria-expanded="true">Communications</button>
      <button id="nested-tab" role="tab" aria-selected="true">Communications</button>
    `);
    const driver = new NewUiDriver(page);
    const tab = { id: 'destination-tab', caption: 'Communications' };
    assert.equal(await driver.isTabSelected(tab), true);
    await page.locator('#nested-tab').evaluate((tab) => tab.setAttribute('aria-selected', 'false'));
    assert.equal(await driver.isTabSelected(tab), false);
    await page.locator('[role="tab"]').evaluateAll((tabs) => tabs.forEach((tab) => tab.setAttribute('aria-selected', 'true')));
    assert.equal(await driver.isTabSelected(tab), false);
  } finally {
    await page.close();
  }
});

test('redirect validation requires the selected leaf for a catalog-proven default-child route', async () => {
  const page = await browser.newPage();
  page.setDefaultTimeout(500);
  try {
    await page.setContent(`
      <button role="tab" aria-expanded="true">Parent</button>
      <button id="child" role="tab" aria-selected="true">Child</button>
    `);
    const ui = new NewUiDriver(page);
    const driver = {
      currentPageId: () => 'destination',
      urlHasTab: (tab: TabConfig) => tab.id === 'child',
      isTabSelected: ui.isTabSelected.bind(ui),
    };
    const target = {
      pageId: 'destination',
      tab: { id: 'parent', caption: 'Parent' },
      defaultTabs: [{ id: 'child', caption: 'Child' }],
    };
    assert.match(await assertRedirectLanding(driver, target), /catalog PageRedirect/);
    await assert.rejects(assertRedirectLanding({ ...driver, urlHasTab: () => false }, target), /is not selected/);
    await page.locator('[role="tab"]').evaluateAll((tabs) => {
      tabs[0].setAttribute('aria-selected', 'true');
      tabs[1].setAttribute('aria-selected', 'false');
    });
    await assert.rejects(assertRedirectLanding(driver, target), /is not selected/);
  } finally {
    await page.close();
  }
});

test('classic reveals the configured field hover action instead of another Edit', async () => {
  const page = await browser.newPage();
  try {
    await page.setContent(`
      <a href="#" id="wrong-edit">Edit</a>
      <div id="profile_section_profile">
        <span id="form_ADDRESS_value">Address value</span>
        <span id="form_PHONE_value">Phone value</span>
      </div>
      <script>
        for (const field of document.querySelectorAll('span')) {
          field.addEventListener('mouseenter', () => {
            document.querySelector('.bbui-forms-fieldmapping-actionhover')?.remove();
            const hover = document.createElement('div');
            hover.className = 'bbui-forms-fieldmapping-actionhover';
            const rect = field.getBoundingClientRect();
            hover.style.cssText = 'position:absolute;left:' + rect.left + 'px;top:' + rect.top + 'px;background:white';
            hover.append(field.cloneNode(true));
            const links = document.createElement('div');
            links.className = 'bbui-forms-fieldmapping-actionhoverlinks';
            links.innerHTML = '<a href="#" data-field="' + field.id + '">Edit</a>';
            hover.append(links);
            document.body.append(hover);
          });
        }
      </script>
    `);
    const control = await new ClassicDriver(page).summaryAction('Edit', { scopeId: 'profile', linkField: 'PHONE' });
    assert.equal(await control.getAttribute('data-field'), 'form_PHONE_value');
    assert.equal(await page.locator('.bbui-forms-fieldmapping-actionhover').isVisible(), true);
  } finally {
    await page.close();
  }
});

test('SKY UX scopes identical Edit buttons to the field, including dynamic description lists', async () => {
  const page = await browser.newPage();
  try {
    await page.setContent(`
      <button>Edit</button>
      <sky-page-header><sky-page-header-details>
        <uim-field-value fieldname="LOOKUPID"><uim-related-action><button id="lookup" aria-label="Edit lookup ID"></button></uim-related-action></uim-field-value>
        <div class="sky-description-list-content">
          <dt>Phone:</dt><dd><uim-field-value><uim-related-action><button id="phone" aria-label="Edit phone"></button></uim-related-action></uim-field-value></dd>
        </div>
      </sky-page-header-details></sky-page-header>
    `);
    const driver = new NewUiDriver(page);
    assert.equal(await (await driver.summaryAction('Edit', { linkField: 'LOOKUPID' })).getAttribute('id'), 'lookup');
    assert.equal(await (await driver.summaryAction('Edit', { linkField: 'PHONENUMBER', fieldCaption: 'Phone' })).getAttribute('id'), 'phone');
  } finally {
    await page.close();
  }
});

test('classic keeps already-visible linked summary actions directly clickable', async () => {
  const page = await browser.newPage();
  try {
    await page.setContent('<div id="profile_section_profile"><a href="#" id="form_SPOUSE_value">Spouse record</a></div>');
    const control = await new ClassicDriver(page).summaryAction('View spouse record', { scopeId: 'profile', linkField: 'SPOUSE' });
    assert.equal(await control.getAttribute('id'), 'form_SPOUSE_value');
    assert.equal(await page.locator('.bbui-forms-fieldmapping-actionhover').count(), 0);
  } finally {
    await page.close();
  }
});

test('ambiguous summary actions fail rather than returning the first matching caption', async () => {
  const page = await browser.newPage();
  try {
    await page.setContent('<sky-page-header><sky-page-header-details><button>Edit</button><button>Edit</button></sky-page-header-details></sky-page-header>');
    await assert.rejects(new NewUiDriver(page).summaryAction('Edit', {}), /unique summary action/);
  } finally {
    await page.close();
  }
});

for (const [ui, Driver, maskClass] of [
  ['classic', ClassicDriver, 'ext-el-mask'],
  ['classic widget progress', ClassicDriver, 'bbui-mask-msg bbui-mask-msg-waitonly'],
  ['classic transparent widget overlay', ClassicDriver, 'blockUI blockOverlay'],
  ['SKY UX', NewUiDriver, 'sky-wait-mask'],
] as const) {
  test(`${ui} refuses a navigation target whose loading mask never clears`, async () => {
    const page = await browser.newPage();
    try {
      await page.setContent(`<div class="${maskClass}" style="opacity:0.01">Still working</div>`);
      await assert.rejects(new Driver(page).waitForPageSettled(1200), /did not finish loading/);
    } finally {
      await page.close();
    }
  });

  test(`${ui} rechecks loading indicators during the final paint interval`, async () => {
    const page = await browser.newPage();
    try {
      await page.setContent(`
        <div id="mask" class="${maskClass}" style="display:none">Still working</div>
        <main id="target"></main>
        <script>
          setTimeout(() => { document.querySelector('#mask').style.display = 'block'; }, 200);
          setTimeout(() => {
            document.querySelector('#mask').style.display = 'none';
            document.querySelector('#target').textContent = 'Loaded target';
          }, 1100);
        </script>
      `);
      await new Driver(page).waitForPageSettled(3000);
      assert.equal(await page.locator('#mask').isVisible(), false);
      assert.equal(await page.locator('#target').textContent(), 'Loaded target');
    } finally {
      await page.close();
    }
  });
}

test('classic waits for visible loading text even when a cached hidden copy comes first', async () => {
  const page = await browser.newPage();
  try {
    await page.setContent(`
      <div style="display:none">Loading...</div>
      <div id="loading">Loading...</div>
      <main id="target"></main>
      <script>
        setTimeout(() => {
          document.querySelector('#loading').style.display = 'none';
          document.querySelector('#target').textContent = 'Loaded target';
        }, 1100);
      </script>
    `);
    await new ClassicDriver(page).waitForPageSettled(3000);
    assert.equal(await page.locator('#loading').isVisible(), false);
    assert.equal(await page.locator('#target').textContent(), 'Loaded target');
  } finally {
    await page.close();
  }
});

test('classic verifies a redirected nested tab without activating a different tab', async () => {
  const page = await browser.newPage();
  page.setDefaultTimeout(500);
  try {
    await page.setContent(`
      <div class="bbui-pages-tabpanel">
        <ul class="x-tab-strip"><li class="x-tab-strip-active"><span class="x-tab-strip-text">Revenue</span></li></ul>
        <ul class="x-tab-strip"><li id="nested" class="x-tab-strip-active"><span class="x-tab-strip-text">Revenue summary</span></li></ul>
      </div>
    `);
    const driver = new ClassicDriver(page);
    const tab = { id: 'nested', caption: 'Revenue summary' };
    assert.equal(await driver.isTabSelected(tab), true);
    await page.locator('#nested').evaluate((el) => el.classList.remove('x-tab-strip-active'));
    assert.equal(await driver.isTabSelected(tab), false);
  } finally {
    await page.close();
  }
});

test('reused actions retain the selected owner for context and legacy checks', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'summary-placement-'));
  const file = path.join(dir, 'Example.Page.xml');
  try {
    fs.writeFileSync(file, `
      <PageDefinitionSpec ID="page">
        <SummarySection ID="old" Visible="=Page.Fields!ISOLDPAGE OR (Not Globals.isWebshell)">
          <DataForm ID="old-profile"/><Actions><Action ID="edit"><ShowDataForm DataFormID="old-form"/></Action></Actions>
        </SummarySection>
        <ExplorerBarSection ID="current" Visible="=Not Page.Fields!ISOLDPAGE andAlso Globals.isWebshell">
          <DataForm ID="current-profile"/><Actions><Action ID="edit"><ShowDataForm DataFormID="current-form"/></Action></Actions>
        </ExplorerBarSection>
      </PageDefinitionSpec>
    `);
    const conditions = ['Page.Fields!ISOLDPAGE', 'Not Globals.isWebshell'];
    assert.ok(legacyVisibility(file, 'edit', conditions, 'old')!.hits.length);
    assert.equal(legacyVisibility(file, 'edit', conditions, 'current')!.hits.length, 0);
    const context = parseActionContext(file, 'edit', 'current')!;
    assert.equal(context.section.id, 'current');
    assert.equal(context.execution?.dataFormId, 'current-form');
    assert.equal(parseActionContext(file, 'edit', 'missing'), undefined);
  } finally {
    fs.rmSync(file);
    fs.rmdirSync(dir);
  }
});
