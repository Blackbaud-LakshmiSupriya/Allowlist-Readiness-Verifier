import type { Page } from '@playwright/test';

import type { FillValue } from '../config/types';
import { labelMatches, normLabel, type ControlInfo, type FocusInfo, type UiDriver } from '../drivers/driver';

export interface KeyboardFillResult {
  /** Labels of the focus stops visited (controls and [buttons]) in Tab order. */
  path: string[];
  filled: string[];
  missed: string[];
  /** Enter was pressed while the Save button had focus AND the dialog subsequently closed. */
  savedViaKeyboard: boolean;
  /** Enter was pressed on Save (regardless of whether the save went through). */
  saveActivated: boolean;
  /** Controls after which focus was dropped to <body> while the dialog stayed open (recovered with Tab). */
  focusLost: string[];
  /** Number of Tab presses needed before focus was inside the dialog (0 = the dialog took focus on open). */
  tabsToEnter: number;
  error?: string;
}

/** Optional network hooks so the walker can wait out a form re-render (e.g. updateField after a combobox change). */
export interface KeyboardHooks {
  mark: () => number;
  settle: (mark: number) => Promise<void>;
}

/**
 * Complete a form the way a keyboard-only / screen-reader user would: Tab through the dialog, type
 * into the fields whose accessible label matches a value to enter, toggle checkboxes with Space,
 * pick combobox options with ArrowDown/Enter, and finally activate Save with Enter.
 *
 * Never uses the pointer. Stops when Save is activated, when focus escapes the dialog, or after the
 * dialog has been cycled without progress. `savedViaKeyboard` is only true once the dialog actually
 * closed after Enter — pressing the key is not proof the button reacted.
 */
export async function keyboardFill(
  driver: UiDriver,
  values: Record<string, FillValue>,
  controls: ControlInfo[],
  hooks?: KeyboardHooks,
  maxTabs = 120,
): Promise<KeyboardFillResult> {
  const page = driver.page;
  const pending = new Map(Object.entries(values));
  const path: string[] = [];
  const filled: string[] = [];
  let savedViaKeyboard = false;
  let saveActivated = false;
  let error: string | undefined;
  const focusLost: string[] = [];
  let lastStop = '(dialog)';
  const backups = new Map<string, number>();
  const visualIndex = (label: string): number => controls.findIndex((c) => c.label && labelMatches(c.label, label));

  // The dialog should take focus when it opens; if it did not (classic Edit leaves focus on the row
  // toolbar), Tab in like a keyboard user would — and remember how many presses that took.
  let f = await driver.focusedElement();
  let tabsToEnter = 0;
  while (!f.insideDialog && tabsToEnter < 40) {
    await page.keyboard.press('Tab');
    await page.waitForTimeout(40);
    tabsToEnter++;
    f = await driver.focusedElement();
  }
  const seen = new Map<string, number>();
  for (let i = 0; i < maxTabs; i++) {
    f = await driver.focusedElement();
    if (!f.insideDialog) {
      // A form that re-renders (e.g. the Value control changes with the chosen Category) can drop focus
      // to <body>. A keyboard user recovers by pressing Tab — do the same, but record the loss.
      const dialogOpen = await driver.dialogAnchor().isVisible().catch(() => false);
      if (dialogOpen && f.tag === 'BODY' && focusLost.length < 3) {
        focusLost.push(lastStop);
        path.push('(focus → body)');
        await page.keyboard.press('Tab');
        await page.waitForTimeout(100);
        f = await driver.focusedElement();
        if (f.insideDialog) continue;
      }
      error = `focus left the dialog (landed on <${f.tag.toLowerCase()}> "${f.name}")`;
      break;
    }
    if (f.isFormControl) path.push(f.label || `(unlabelled ${f.type ?? f.tag.toLowerCase()})`);
    else if (f.tag === 'BUTTON' || f.role === 'button' || f.tag === 'A') path.push(`[${f.name || f.tag.toLowerCase()}]`);
    lastStop = path[path.length - 1] ?? lastStop;

    // Pushed past a field that still needs a value (a re-render moved focus)? Shift+Tab back to it.
    if (f.isFormControl && f.label) {
      const here = visualIndex(f.label);
      const behind = [...pending.keys()].find((k) => {
        const idx = visualIndex(k);
        return idx !== -1 && here !== -1 && idx < here && (backups.get(k) ?? 0) < 2;
      });
      if (behind) {
        backups.set(behind, (backups.get(behind) ?? 0) + 1);
        path.push('(Shift+Tab)');
        const m = hooks?.mark();
        await page.keyboard.press('Shift+Tab');
        if (hooks && m !== undefined) await hooks.settle(m);
        else await page.waitForTimeout(60);
        continue;
      }
    }

    if (f.isFormControl && f.label) {
      // Exact label first, prefix second — so "Address" never lands on "Address is confidential".
      const keys = [...pending.keys()];
      const key = keys.find((k) => normLabel(k).toLowerCase() === normLabel(f.label).toLowerCase()) ?? keys.find((k) => labelMatches(f.label, k));
      if (key !== undefined && (await typeValue(page, f, pending.get(key)!, hooks))) {
        pending.delete(key);
        filled.push(key);
      }
    }
    if ((f.tag === 'BUTTON' || f.role === 'button') && /^save$/i.test(f.name.trim()) && pending.size === 0) {
      await page.keyboard.press('Enter');
      saveActivated = true;
      try {
        await driver.dialogAnchor().waitFor({ state: 'hidden', timeout: 20_000 });
        savedViaKeyboard = true;
      } catch {
        error = 'Enter on Save did not close the dialog (validation error or button did not react)';
      }
      break;
    }
    const id = f.id || `${f.tag}:${f.name}`;
    const visits = (seen.get(id) ?? 0) + 1;
    seen.set(id, visits);
    if (visits > 2) {
      error = `cycled the dialog twice without reaching ${pending.size ? `field(s) ${[...pending.keys()].join(', ')}` : 'the Save button'}`;
      break;
    }
    // Leaving a field commits it (updateField); let that round-trip — and any re-render it causes — finish
    // before reading where focus landed.
    const tabMark = hooks?.mark();
    await page.keyboard.press('Tab');
    if (hooks && tabMark !== undefined) await hooks.settle(tabMark);
    else await page.waitForTimeout(60);
  }
  void controls;
  return { path, filled, missed: [...pending.keys()], savedViaKeyboard, saveActivated, focusLost, tabsToEnter, error };
}

/** @returns true when the value was actually entered into a compatible control. */
async function typeValue(page: Page, focused: FocusInfo, value: FillValue, hooks?: KeyboardHooks): Promise<boolean> {
  const isCheck = focused.type === 'checkbox' || focused.type === 'radio';
  if (typeof value === 'boolean') {
    if (!isCheck) return false;
    const checked = await page.evaluate(() => (document.activeElement as HTMLInputElement | null)?.checked ?? false);
    if (checked !== value) await page.keyboard.press('Space');
    return true;
  }
  if (isCheck) return false;
  if (typeof value === 'object') {
    // Combobox / autocomplete: type, wait for the suggestion list (its data-source call + render), pick.
    // If no suggestion renders in time, do NOT press Enter blindly — an unselected autocomplete keeps the
    // typed text, passes client-side validation and is rejected by the server ("Required field missing").
    const m0 = hooks?.mark();
    await page.keyboard.press('Control+A');
    await page.keyboard.type(value.option, { delay: 20 });
    if (hooks && m0 !== undefined) await hooks.settle(m0);
    else await page.waitForTimeout(800);
    const options = page.locator('[role="option"], [role="listbox"] li, .x-combo-list-item').filter({ visible: true });
    const listed = await options.first().waitFor({ state: 'visible', timeout: 8_000 }).then(() => true).catch(() => false);
    if (!listed) return false;
    await page.keyboard.press('ArrowDown');
    // Choosing an option may rebuild dependent controls (Category → Value); wait for that round-trip.
    const m = hooks?.mark();
    await page.keyboard.press('Enter');
    if (hooks && m !== undefined) await hooks.settle(m);
    else await page.waitForTimeout(800);
    return true;
  }
  await page.keyboard.press('Control+A');
  await page.keyboard.type(value, { delay: 15 });
  return true;
}
