import type { ActionConfig, FeatureConfig, LifecycleConfig } from './types';
import { contactInformation } from './features/contact-information';
import { lockbox } from './features/lockbox';
import { contactInformationSpouse } from './features/contact-information-spouse';
import { wealthAndRatingsPageModelScoresAndRatings } from './features/wealth-and-ratings-page-model-scores-and-ratings';
import { wealthAndRatingsPageSocialSummary } from './features/wealth-and-ratings-page-social-summary';
import { wealthAndRatingsPagePhilanthropicGifts } from './features/wealth-and-ratings-page-philanthropic-gifts';
import { wealthAndRatingsPageWealthIndicators } from './features/wealth-and-ratings-page-wealth-indicators';
import { wealthAndRatingsPageIncomeCompensation } from './features/wealth-and-ratings-page-income-compensation';
import { wealthAndRatingsPageOtherAssets } from './features/wealth-and-ratings-page-other-assets';

/** Every feature config known to the framework. Add new configs here. */
export const allFeatures: FeatureConfig[] = [contactInformation, lockbox, contactInformationSpouse, wealthAndRatingsPageModelScoresAndRatings, wealthAndRatingsPageSocialSummary, wealthAndRatingsPagePhilanthropicGifts, wealthAndRatingsPageWealthIndicators, wealthAndRatingsPageIncomeCompensation, wealthAndRatingsPageOtherAssets];

/**
 * Features selected for this run.
 *   FEATURE=contact-information            one feature
 *   FEATURE=contact-information,lockbox    several
 *   (unset)                                all
 */
export function selectedFeatures(): FeatureConfig[] {
  const raw = process.env.FEATURE?.trim();
  if (!raw) return allFeatures;
  const keys = raw.split(',').map((k) => k.trim().toLowerCase()).filter(Boolean);
  const picked = allFeatures.filter((f) => keys.includes(f.key.toLowerCase()));
  const unknown = keys.filter((k) => !allFeatures.some((f) => f.key.toLowerCase() === k));
  if (unknown.length) {
    throw new Error(
      `Unknown FEATURE key(s): ${unknown.join(', ')}. Known: ${allFeatures.map((f) => f.key).join(', ')}`,
    );
  }
  return picked;
}

/**
 * Optional story filter: STORY=4042043 or STORY=4042043,4042046.
 * Applies to actions, and to tab/section stories.
 */
export function storyFilter(): Set<number> | undefined {
  const raw = process.env.STORY?.trim();
  if (!raw) return undefined;
  return new Set(raw.split(',').map((s) => Number(s.trim())).filter((n) => Number.isFinite(n)));
}

export function selectedActions(feature: FeatureConfig): ActionConfig[] {
  const filter = storyFilter();
  return filter ? feature.actions.filter((a) => filter.has(a.storyId)) : feature.actions;
}

export function storySelected(storyId: number | undefined): boolean {
  if (storyId === undefined) return false;
  const filter = storyFilter();
  return filter ? filter.has(storyId) : true;
}

/**
 * Deep (data-writing lifecycle) is the only mode on main. The cancel-only "safe" specs and their
 * write blocker are parked on branch `backlog/safe-mode`; DEEP=0 is no longer honoured.
 */
export function isDeep(): boolean {
  return true;
}

/** Lifecycles selected for this run (LIFECYCLE=email,phone to narrow). */
export function selectedLifecycles(feature: FeatureConfig): LifecycleConfig[] {
  const all = feature.lifecycles ?? [];
  const raw = process.env.LIFECYCLE?.trim();
  if (!raw) return all;
  const keys = raw.split(',').map((k) => k.trim().toLowerCase()).filter(Boolean);
  return all.filter((l) => keys.includes(l.key.toLowerCase()));
}

/** Per-run unique token so every lifecycle's marker rows are distinguishable from older leftovers. */
export const RUN_TOKEN = {
  ts: Date.now().toString(36).slice(-6),
  digits: String(Date.now()).slice(-6),
};

export function substitute(value: string): string {
  return value.replace(/\{ts\}/g, RUN_TOKEN.ts).replace(/\{digits\}/g, RUN_TOKEN.digits);
}

/** Inverse of `substitute` for recorded payloads: per-run tokens become placeholders so both UIs' data compare equal. */
export function maskRunToken<T>(value: T): T {
  if (typeof value === 'string') {
    return value.split(RUN_TOKEN.ts).join('{ts}').split(RUN_TOKEN.digits).join('{digits}') as unknown as T;
  }
  if (Array.isArray(value)) return value.map(maskRunToken) as unknown as T;
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) out[k] = maskRunToken(v);
    return out as T;
  }
  return value;
}
