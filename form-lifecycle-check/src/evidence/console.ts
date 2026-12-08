import type { ConsoleMessage, Page } from '@playwright/test';

export interface ConsoleEntry {
  t: number;
  type: string;
  text: string;
}

/**
 * Tracks console errors so a flow can report the DELTA it introduced.
 * Both CRM UIs emit a steady baseline of console errors on page load (classic ~40, new UI ~20),
 * so absolute counts are meaningless — only new errors during an interaction are reported.
 */
export class ConsoleRecorder {
  readonly errors: ConsoleEntry[] = [];
  readonly pageErrors: ConsoleEntry[] = [];
  #start = Date.now();

  constructor(page: Page) {
    page.on('console', (m: ConsoleMessage) => {
      if (m.type() === 'error') {
        this.errors.push({ t: Date.now() - this.#start, type: m.type(), text: m.text().slice(0, 500) });
      }
    });
    page.on('pageerror', (e) => {
      this.pageErrors.push({ t: Date.now() - this.#start, type: 'pageerror', text: String(e.message ?? e).slice(0, 500) });
    });
  }

  mark(): { errors: number; pageErrors: number } {
    return { errors: this.errors.length, pageErrors: this.pageErrors.length };
  }

  since(mark: { errors: number; pageErrors: number }): ConsoleEntry[] {
    return [...this.errors.slice(mark.errors), ...this.pageErrors.slice(mark.pageErrors)];
  }

  /** Noise that is known-benign in the UAT environment and should not fail a check. */
  static isNoise(e: ConsoleEntry): boolean {
    return /favicon|remote-modules\/container-aliases|404 \(Not Found\)|status of 404|ERR_BLOCKED_BY_CLIENT|third-party cookie|Refused to (load|frame)|net::ERR_|signalr|wss:\/\//i.test(
      e.text,
    );
  }
}
