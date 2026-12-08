import type { Page, Request, Response } from '@playwright/test';

export interface RecordedCall {
  index: number;
  method: string;
  url: string;
  status?: number;
  /** ms since recorder start */
  t: number;
  /** Parsed query params (lower-cased keys). */
  params: Record<string, string>;
  /** Request body (POST data), capped. */
  requestBody?: string;
  /** Response body (captured for CRM service calls and classic form HTML), capped. */
  body?: string;
  /** True when the safety route aborted the request before it reached the server. */
  blocked?: boolean;
}

/** Compact, comparable description of a call (what the reporter diffs across UIs). */
export interface CallSummary {
  service: string;
  action: string;
  method: string;
  status?: number;
  ids: Record<string, string>;
}

const INTERESTING =
  /WebShellService\.ashx|UIModelingService\.ashx|WebShellDataListService\.ashx|WebShellListBuilderService\.ashx|\/webui\/mc\/|remote-modules\/container-aliases|\/browser\/htmlforms\//i;
const BODY_CAP = 400_000;
/** Background chatter that must not count as "extra calls" or evidence. */
export const NOISE_ACTIONS = /^(keepAlive|userGetLastLoginDate|userGetFunctionalAreaHistory|getPageHelpkey|GETHELPTYPE)$/i;
/** Query params that identify WHAT a call operates on (compared across UIs); everything else is transport noise. */
const ID_PARAMS = [
  'actionid',
  'pageid',
  'tabid',
  'sectionid',
  'datalistid',
  'dataforminstanceid',
  'recordoperationid',
  'contextrecordid',
  'pagerecordid',
  'recordid',
  'fieldid',
];
/**
 * Read-only service actions whose EXACT name happens to contain a write verb. Deliberately exact-match
 * (a prefix list would exempt real writes such as "sessionSave"). Currently empty: across full runs of
 * both UIs the observed actions were closeFormSession, createDataFormSession,
 * createDataListFilterFormSession, evaluate*SectionActions, GETHELPTYPE, getPage*, getPageTab,
 * recordOperationGetPrompt, sessionStart, simpleDataListLoad, userGet* — none collide. Add a name here
 * only when a real read-only collision is observed (it will show up as a BLK entry in network-calls.txt).
 */
const READ_ONLY_ACTIONS = new Set<string>(); // lower-cased exact action names
/**
 * Write verbs: any CRM service action containing one of these is treated as a data mutation.
 * `confirm` is included because the UIModel save call is literally `confirmFormSession`.
 */
const SAVE_VERBS = /save|submit|confirm/i;
const EXECUTE_VERBS = /perform|execute|delete|remove/i;

function isReadOnly(action: string): boolean {
  return READ_ONLY_ACTIONS.has(action.toLowerCase());
}

/**
 * Records CRM service calls (WebShell / UIModeling / DataList / remote modules) for a page so that
 * tests can prove an action really fired the expected server-side operation.
 *
 * Both UIs call the same .ashx services (the new UI via the uxbff proxy), so the same matchers work
 * for classic and new UI — though the new UI issues richer per-action calls.
 */
export class NetworkRecorder {
  readonly calls: RecordedCall[] = [];
  #start = Date.now();
  #seq = 0;

  constructor(private readonly page: Page) {
    page.on('request', (req) => this.#onRequest(req));
    page.on('response', (res) => this.#onResponse(res));
  }

  /**
   * Install the write-blocking route: any CRM service call whose `action` matches the mutation
   * denylist is aborted client-side (and recorded as blocked) so a checklist run can never persist
   * anything — even if a UI executes an operation without the expected confirmation prompt.
   */
  async blockMutations(): Promise<void> {
    await this.page.route(/WebShellService\.ashx|UIModelingService\.ashx|WebShellDataListService\.ashx/i, (route) => {
      const req = route.request() as Request & { __rec?: RecordedCall };
      if (NetworkRecorder.isMutating(req.url())) {
        // Route handlers may run before the 'request' event — record here and let #onRequest dedupe.
        const rec = req.__rec ?? this.#record(req);
        rec.blocked = true;
        return route.abort('blockedbyclient');
      }
      return route.continue();
    });
  }

  #record(req: Request & { __rec?: RecordedCall }): RecordedCall {
    const url = req.url();
    const call: RecordedCall = {
      index: this.#seq++,
      method: req.method(),
      url,
      t: Date.now() - this.#start,
      params: parseParams(url),
      requestBody: req.postData()?.slice(0, BODY_CAP) ?? undefined,
    };
    this.calls.push(call);
    req.__rec = call;
    return call;
  }

  #onRequest(req: Request & { __rec?: RecordedCall }): void {
    if (req.__rec || !INTERESTING.test(req.url())) return;
    this.#record(req);
  }

  #onResponse(res: Response): void {
    const rec = (res.request() as Request & { __rec?: RecordedCall }).__rec;
    if (!rec) return;
    rec.status = res.status();
    // Keep bodies of CRM service calls (JSON) and classic form HTML (custom-JS check); skip remote-module JS bundles.
    if (!/remote-modules\/container-aliases/i.test(rec.url)) {
      res
        .text()
        .then((t) => (rec.body = t.slice(0, BODY_CAP)))
        .catch(() => undefined);
    }
  }

  /** Index to use as a "since" marker before performing an action. */
  mark(): number {
    return this.#seq;
  }

  since(mark: number): RecordedCall[] {
    return this.calls.filter((c) => c.index >= mark);
  }

  /** Calls in [from, to) that are not background chatter. */
  between(from: number, to: number = Number.MAX_SAFE_INTEGER): RecordedCall[] {
    return this.calls.filter((c) => c.index >= from && c.index < to && !NetworkRecorder.isNoise(c));
  }

  static isNoise(c: RecordedCall): boolean {
    return NOISE_ACTIONS.test(c.params['action'] ?? '');
  }

  /** Wait until the (non-noise) calls issued since `mark` have all received a response (or timeout). */
  /**
   * Wait until the CRM traffic started since `mark` has gone quiet: every non-noise call has a response,
   * nothing new has started for `quietMs`, and at least `graceMs` have passed — UIs issue follow-up
   * requests a beat after an event (ExtJS commits a field on blur via a deferred handler; the response
   * then re-renders dependent controls and triggers more calls). Uses a monotonic clock so a system
   * clock jump cannot cut the wait short or stretch it.
   */
  async settle(mark: number, timeoutMs = 10_000, { graceMs = 400, quietMs = 300 } = {}): Promise<void> {
    const start = performance.now();
    let lastChange = start;
    let seenCompleted = -1;
    let seenTotal = -1;
    while (performance.now() - start < timeoutMs) {
      const calls = this.since(mark).filter((c) => !c.blocked && !NetworkRecorder.isNoise(c));
      const completed = calls.filter((c) => c.status !== undefined).length;
      if (calls.length !== seenTotal || completed !== seenCompleted) {
        seenTotal = calls.length;
        seenCompleted = completed;
        lastChange = performance.now();
      }
      const pending = calls.length - completed;
      const now = performance.now();
      if (pending === 0 && now - lastChange >= quietMs && now - start >= graceMs) return;
      await this.page.waitForTimeout(100);
    }
  }

  /** Comparable summary of a call: service, action, status and the identifying ids. */
  static summarize(c: RecordedCall): CallSummary {
    const svc =
      c.url.match(/(WebShellService|UIModelingService|WebShellDataListService|WebShellListBuilderService)/i)?.[1] ??
      (/remote-modules/i.test(c.url) ? 'remote-module' : /htmlforms/i.test(c.url) ? 'htmlform' : /\/webui\/mc\//i.test(c.url) ? 'metadata' : 'other');
    let action = c.params['action'] ?? '';
    if (!action && svc === 'remote-module') action = c.url.match(/container-aliases\/([^/]+)/i)?.[1] ?? '';
    if (!action && svc === 'htmlform') action = c.url.match(/htmlforms\/(.+?)(?:\.\d+_bbcf)?\.ashx|htmlforms\/([^?]+)/i)?.slice(1).find(Boolean) ?? '';
    const ids: Record<string, string> = {};
    for (const k of ID_PARAMS) if (c.params[k]) ids[k] = c.params[k].toLowerCase();
    return { service: svc, action, method: c.method, status: c.blocked ? -1 : c.status, ids };
  }

  /** Response parsed as JSON, or undefined. */
  static json(c: RecordedCall | undefined): unknown {
    if (!c?.body) return undefined;
    try {
      return JSON.parse(c.body);
    } catch {
      return undefined;
    }
  }

  /**
   * Custom-JS detection for a classic form: the form's HTML resource (browser/htmlforms/…html) is
   * scanned for <script> tags — external `src` files and inline blocks. Empty result = no custom JS.
   */
  static customJs(htmlBody: string): { files: string[]; inlineBlocks: number } {
    const files = [...htmlBody.matchAll(/<script[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]);
    const inlineBlocks = [...htmlBody.matchAll(/<script(?![^>]*\bsrc\s*=)[^>]*>[\s\S]*?<\/script>/gi)].filter(
      (m) => m[0].replace(/<\/?script[^>]*>/gi, '').trim().length > 0,
    ).length;
    return { files, inlineBlocks };
  }

  /** Wait (poll) until a matching call has completed with a status, or time out (monotonic clock). */
  async waitFor(
    predicate: (c: RecordedCall) => boolean,
    { since = 0, timeoutMs = 15_000 }: { since?: number; timeoutMs?: number } = {},
  ): Promise<RecordedCall | undefined> {
    const start = performance.now();
    while (performance.now() - start < timeoutMs) {
      const hit = this.since(since).find((c) => predicate(c) && c.status !== undefined);
      if (hit) return hit;
      await this.page.waitForTimeout(250);
    }
    return this.since(since).find(predicate);
  }

  // ── Matchers for known CRM service calls ────────────────────────────────

  /** WebShellService action=getPage for the page under test. */
  static isGetPage(pageId: string) {
    return (c: RecordedCall) =>
      /WebShellService/i.test(c.url) &&
      c.params['action'] === 'getPage' &&
      eq(c.params['pageid'], pageId);
  }

  /** New UI: WebShellService action=getPageDataListSectionAction&actionId=… (action invocation). */
  static isSectionAction(actionId: string) {
    return (c: RecordedCall) =>
      /WebShellService/i.test(c.url) &&
      /^getPage(DataList|DataForm)?SectionAction$/i.test(c.params['action'] ?? '') &&
      eq(c.params['actionid'], actionId);
  }

  /** UIModelingService action=createDataFormSession&dataFormInstanceId=… */
  static isFormSession(dataFormInstanceId: string) {
    return (c: RecordedCall) =>
      /UIModelingService/i.test(c.url) &&
      c.params['action'] === 'createDataFormSession' &&
      eq(c.params['dataforminstanceid'], dataFormInstanceId);
  }

  /** WebShellService action=recordOperationGetPrompt&recordOperationId=… */
  static isRecordOpPrompt(recordOperationId: string) {
    return (c: RecordedCall) =>
      /WebShellService/i.test(c.url) &&
      c.params['action'] === 'recordOperationGetPrompt' &&
      eq(c.params['recordoperationid'], recordOperationId);
  }

  /** Section-action metadata response whose body references the given id (e.g. a record-operation GUID). */
  static isSectionActionMentioning(actionId: string, id: string) {
    const needle = id.toLowerCase();
    return (c: RecordedCall) => NetworkRecorder.isSectionAction(actionId)(c) && !!c.body && c.body.toLowerCase().includes(needle);
  }

  /** Any data form SAVE — must never appear in a checklist run (any service, broad match). */
  static isFormSave() {
    return (c: RecordedCall) => {
      const a = c.params['action'] ?? '';
      return !!a && !isReadOnly(a) && SAVE_VERBS.test(a);
    };
  }

  /** Any record-operation / CLR EXECUTION — must never appear in a checklist run (any service, broad match). */
  static isRecordOpPerform() {
    return (c: RecordedCall) => {
      const a = c.params['action'] ?? '';
      return !!a && !isReadOnly(a) && EXECUTE_VERBS.test(a);
    };
  }

  /** Union of the two safety matchers — used by the request-blocking route. */
  static isMutating(url: string): boolean {
    const action = parseParams(url)['action'] ?? '';
    if (!action || isReadOnly(action)) return false;
    return SAVE_VERBS.test(action) || EXECUTE_VERBS.test(action);
  }

  /** WebShellDataListService load for a data list. */
  static isDataListLoad(dataListId: string) {
    return (c: RecordedCall) =>
      /WebShellDataListService/i.test(c.url) && eq(c.params['datalistid'], dataListId);
  }

  /** Remote module (CLR custom action script) load. */
  static isRemoteModule(substring: string) {
    const s = substring.toLowerCase();
    return (c: RecordedCall) => /remote-modules\/container-aliases/i.test(c.url) && c.url.toLowerCase().includes(s);
  }

  /** UIModelingService action=confirmFormSession — the actual form SAVE (both UIs). */
  static isSave() {
    return (c: RecordedCall) => /UIModelingService/i.test(c.url) && /^confirmFormSession$/i.test(c.params['action'] ?? '');
  }

  /** Classic form HTML resource (browser/htmlforms/<path>.html…) — carries any custom JS. */
  static isHtmlForm() {
    return (c: RecordedCall) => /\/browser\/htmlforms\/.+\.html/i.test(c.url);
  }

  /**
   * Data list output definition (webui/mc/d/<dataListId>.<ts>_bbmd.ashx) — output fields with captions
   * and IsHidden. Both UIs request it, but the browser may serve it from cache, so callers treat a
   * missing call as N/A.
   */
  static isDataListMetadata(dataListId: string) {
    const id = dataListId.toLowerCase();
    return (c: RecordedCall) => /\/webui\/mc\/d\//i.test(c.url) && c.url.toLowerCase().includes(`/${id}.`);
  }

  /** WebShellListBuilderService output load (list builder sections; the action parameter is empty). */
  static isListBuilderLoad(queryViewId?: string) {
    return (c: RecordedCall) =>
      /WebShellListBuilderService/i.test(c.url) && (!queryViewId || !c.params['queryviewid'] || eq(c.params['queryviewid'], queryViewId));
  }

  /**
   * Any call that loads a UI widget's data: its data list, its data form session, or a widget-specific
   * WebShell action. Used for UI widget sections, whose data source varies by widget.
   */
  static isUiWidgetData() {
    return (c: RecordedCall) =>
      /WebShellDataListService/i.test(c.url) ||
      (/UIModelingService/i.test(c.url) && c.params['action'] === 'createDataFormSession') ||
      /widget/i.test(c.params['action'] ?? '');
  }

  /** Compact text summary of the interesting calls since a mark (for attachments). */
  summary(since = 0): string {
    return this.since(since)
      .map((c) => {
        const a = c.params['action'] ?? '';
        const ids = ['actionid', 'dataforminstanceid', 'recordoperationid', 'datalistid', 'pageid']
          .filter((k) => c.params[k])
          .map((k) => `${k}=${c.params[k]}`)
          .join(' ');
        const svc = c.url.match(/(WebShellService|UIModelingService|WebShellDataListService|container-aliases\/[^/]+)/i)?.[1] ?? c.url;
        const status = c.blocked ? 'BLK' : String(c.status ?? '···');
        return `${status.padEnd(3)} ${c.method.padEnd(4)} ${svc} ${a} ${ids}`.trimEnd();
      })
      .join('\n');
  }
}

function parseParams(url: string): Record<string, string> {
  const params: Record<string, string> = {};
  try {
    new URL(url).searchParams.forEach((v, k) => (params[k.toLowerCase()] = v));
  } catch {
    /* ignore */
  }
  return params;
}

function eq(a: string | undefined, b: string | undefined): boolean {
  return !!a && !!b && a.toLowerCase() === b.toLowerCase();
}
