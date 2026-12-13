import { allFeatures as checklistRunnerFeatures } from '../../../form-lifecycle-check/src/config/registry';

import { actionConfigs } from './actions';
import { sectionConfigs } from './sections';
import { tabConfigs } from './tabs';
import type { ActionConfig, ActionTestConfig, FeatureConfig, TabTestConfig } from './types';

/**
 * Every page + section this runner knows: the section configs in ./sections, plus the feature configs
 * of the sibling form-lifecycle-check (imported READ-ONLY — plain data, never modified from here), so a
 * section story that already has a config there needs nothing new. A key defined here wins.
 */
export const allFeatures: FeatureConfig[] = [
  ...sectionConfigs,
  ...(checklistRunnerFeatures as FeatureConfig[]).filter((f) => !sectionConfigs.some((s) => s.key === f.key)),
];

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
  const known = [...allFeatures, ...allTabConfigs, ...allActionConfigs].map((f) => f.key.toLowerCase());
  const unknown = keys.filter((k) => !known.includes(k));
  if (unknown.length) {
    throw new Error(`Unknown FEATURE key(s): ${unknown.join(', ')}. Known: ${known.join(', ')}`);
  }
  return picked;
}

/**
 * Every tab under test: the tab configs in ./tabs, plus form-lifecycle-check features whose tab carries a
 * storyId (their one configured section stands in for the tab's section list). A story defined here wins.
 */
export const allTabConfigs: TabTestConfig[] = [
  ...tabConfigs,
  ...(checklistRunnerFeatures as FeatureConfig[])
    .filter((f) => f.tab.storyId !== undefined && !tabConfigs.some((t) => t.tab.storyId === f.tab.storyId))
    .filter((f) => typeof f.tab.caption === 'string')
    .map(
      (f): TabTestConfig => ({
        key: `${f.key}-tab`,
        title: `${f.page.name} — ${String(f.tab.caption)} tab`,
        specFile: f.specFile,
        page: f.page,
        records: f.records,
        tab: { ...f.tab, storyId: f.tab.storyId!, caption: f.tab.caption as string },
        sections: [
          {
            id: f.section.id,
            caption: f.section.caption,
            type: { 'data-list': 'DataList', 'list-builder': 'ListBuilder', 'data-form': 'DataForm', 'ui-widget': 'UIWidget' }[f.section.kind],
            supported: true,
          },
        ],
      }),
    ),
];

/** Tab configs selected by FEATURE (config key) — unknown keys are ignored here, the section side reports them. */
export function selectedTabConfigs(): TabTestConfig[] {
  const raw = process.env.FEATURE?.trim();
  if (!raw) return allTabConfigs;
  const keys = raw.split(',').map((k) => k.trim().toLowerCase()).filter(Boolean);
  return allTabConfigs.filter((t) => keys.includes(t.key.toLowerCase()));
}

/** A form-lifecycle-check action config (form / delete actions) as an action parity config — read-only use. */
function fromChecklistAction(f: FeatureConfig, a: ActionConfig): ActionTestConfig {
  const placement: ActionTestConfig['placement'] =
    a.placement.type === 'add-menu'
      ? { kind: 'section-group', groupCaption: a.placement.menuCaption ?? 'Add' }
      : a.placement.type === 'row'
        ? { kind: 'row', rowMatch: a.placement.rowMatch }
        : { kind: 'section-toolbar' };
  return {
    key: `${f.key}-${a.storyId}`,
    title: `${f.page.name} — ${f.section.caption} — ${a.name}`,
    specFile: f.specFile,
    page: f.page,
    records: f.records,
    tab: f.tab,
    section: { id: f.section.id, caption: f.section.caption, ...(f.section.captionMatch ? { captionMatch: f.section.captionMatch } : {}), kind: f.section.kind },
    placement,
    action: {
      id: a.id,
      storyId: a.storyId,
      caption: a.caption,
      execution: a.kind === 'add-form' ? 'ShowAddDataForm' : a.kind === 'edit-form' ? 'ShowDataForm' : a.expect.clrScript ? 'ExecuteCLRAction' : 'ExecuteRecordOperation',
      dataFormId: a.expect.dataFormInstanceId,
      dialogTitle: a.expect.dialogTitle,
      recordOperationId: a.expect.recordOperationId,
      clrScript: a.expect.clrScript,
      visible: a.condition,
    },
  };
}

/**
 * Every action under test: the action configs in ./actions, plus the actions of form-lifecycle-check
 * features (read-only: opened and cancelled / declined, never saved). A story defined here wins.
 */
export const allActionConfigs: ActionTestConfig[] = [
  ...actionConfigs,
  ...(checklistRunnerFeatures as FeatureConfig[]).flatMap((f) =>
    f.actions.filter((a) => !actionConfigs.some((c) => c.action.storyId === a.storyId)).map((a) => fromChecklistAction(f, a)),
  ),
];

/** Action configs selected by FEATURE (config key). */
export function selectedActionConfigs(): ActionTestConfig[] {
  const raw = process.env.FEATURE?.trim();
  if (!raw) return allActionConfigs;
  const keys = raw.split(',').map((k) => k.trim().toLowerCase()).filter(Boolean);
  return allActionConfigs.filter((t) => keys.includes(t.key.toLowerCase()));
}

/** Optional story filter: STORY=4017420 or STORY=4017420,4042044. */
export function storyFilter(): Set<number> | undefined {
  const raw = process.env.STORY?.trim();
  if (!raw) return undefined;
  return new Set(raw.split(',').map((s) => Number(s.trim())).filter((n) => Number.isFinite(n)));
}

export function storySelected(storyId: number | undefined): boolean {
  if (storyId === undefined) return false;
  const filter = storyFilter();
  return filter ? filter.has(storyId) : true;
}
