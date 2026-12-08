import { test as base } from '@playwright/test';

import type { UiKind } from './config/types';
import { ClassicDriver } from './drivers/classic';
import type { UiDriver } from './drivers/driver';
import { NewUiDriver } from './drivers/newui';
import { ConsoleRecorder } from './evidence/console';
import { NetworkRecorder } from './evidence/network';

export interface CrmFixtures {
  /** Selected per Playwright project (`use: { ui: 'classic' | 'new-ui' }`). */
  ui: UiKind;
  driver: UiDriver;
  net: NetworkRecorder;
  con: ConsoleRecorder;
}

export const test = base.extend<CrmFixtures>({
  ui: ['classic', { option: true }],

  // Recorders attach listeners before any navigation happens in the test body. Section parity is
  // read-only, so the write-blocking route is always installed: any save / execute call a UI issues is
  // aborted client-side and recorded. `auto` so every test records network evidence.
  net: [
    async ({ page }, use) => {
      const recorder = new NetworkRecorder(page);
      await recorder.blockMutations();
      await use(recorder);
    },
    { auto: true },
  ],
  con: async ({ page }, use) => {
    await use(new ConsoleRecorder(page));
  },
  driver: async ({ page, ui }, use) => {
    await use(ui === 'classic' ? new ClassicDriver(page) : new NewUiDriver(page));
  },
});

export { expect } from '@playwright/test';
