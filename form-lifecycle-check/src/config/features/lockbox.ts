import type { FeatureConfig } from '../types';

/**
 * Reference config — Feature 4014417, Revenue Transaction page Lockbox tab (RevenueTransaction.Page.xml
 * lines 2919–2930). Stories 3968677/3968678/3968679 were verified manually on 2026-08-25 (all PASS in
 * both UIs); this config must reproduce those results and doubles as a framework regression check.
 */
export const lockbox: FeatureConfig = {
  key: 'lockbox',
  title: 'Revenue Transaction — Lockbox tab / section / Edit',
  adoFeatureId: 4014417,
  specFile: 'Blackbaud.AppFx.Fundraising.Catalog\\RevenueTransaction.Page.xml',
  page: { id: '387f861b-6c03-486c-9ff5-9cc5bb7a5275', name: 'Revenue Transaction' },
  records: {
    positive: {
      id: 'ef235396-9136-4272-ad44-edbe0f00c034',
      label: 'Payment rev-10001863 — Julie M. Bach, $33,333.00 Check, 12/10/2025',
    },
    negative: {
      id: '4469da57-7ab9-45e2-9797-0983ed5529d5',
      label: 'Pledge 7/3/2026 $10.00 — ABC Learning Center (ISPAYMENT = false)',
    },
  },
  tab: {
    id: '3df7bbd7-6ba9-496d-ac14-033bc3527738',
    caption: 'Lockbox',
    storyId: 3968677,
    hiddenOnNegative: true, // Visible="=Fields!ISPAYMENT and Not Fields!ISMISCELLANEOUSPAYMENT"
  },
  section: {
    id: 'ab57eeda-b7ba-417d-be56-f33429bd4e68',
    caption: 'Lockbox',
    kind: 'data-form',
    viewFormId: 'f7afaa09-ee3d-43d1-950e-2c402e8888d1',
    storyId: 3968678,
    expectedFields: ['Lockbox', 'Batch number', 'Batch sequence'],
  },
  actions: [
    {
      storyId: 3968679,
      name: 'Edit (Lockbox)',
      id: 'b2329e02-86c8-4010-b2a6-efe2f56fd3ca',
      caption: 'Edit',
      kind: 'edit-form',
      placement: { type: 'section-header' },
      expect: {
        dialogTitle: 'Edit lockbox revenue',
        dataFormInstanceId: '1fc17b20-ab0e-4b92-9b85-396aca270ad5',
        minFields: 3,
        fieldLabels: ['Lockbox', 'Batch number', 'Batch sequence'],
      },
    },
  ],
};
