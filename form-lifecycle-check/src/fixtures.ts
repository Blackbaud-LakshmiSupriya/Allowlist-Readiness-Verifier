import { test as base } from '@playwright/test';

import { isDeep } from './config/registry';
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

  // Recorders attach listeners before any navigation happens in the test body. The lifecycle specs
  // intentionally write marked rows, so the write-blocking route is not installed here (it belongs to
  // the cancel-only mode parked on branch `backlog/safe-mode`); integrity is guarded by the baseline
  // row-count check instead. `auto` so every test records network evidence even if it never reads `net`.
  net: [
    async ({ page }, use) => {
      const recorder = new NetworkRecorder(page);
      if (!isDeep()) await recorder.blockMutations();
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
