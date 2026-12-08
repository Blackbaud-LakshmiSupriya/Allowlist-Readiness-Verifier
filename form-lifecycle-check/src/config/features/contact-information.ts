import type { FeatureConfig } from '../types';

/**
 * Feature 4041987 — Update Contact Information page (ConstituentSpouseRemove.Page.xml)
 * Tab "<constituent name>" (F6AA1D8E) → Section "Contact information" (5F7B65B3)
 * Data list: Contact Information List (5DF92861) — rows have CONTACTTYPECODE 0/1/2.
 *
 * All 9 actions are "Unfinished:" verification stories in sprint B6S3 (Comet).
 * The page context record is a Relationship (constituent ↔ spouse).
 */
export const contactInformation: FeatureConfig = {
  key: 'contact-information',
  title: 'Update Contact Information — Contact information section actions',
  adoFeatureId: 4041987,
  specFile: 'Blackbaud.AppFx.Constituent.Catalog\\ConstituentSpouseRemove.Page.xml',
  page: { id: 'd82c4e5c-a28a-48a1-963a-86cd6fdc6c0c', name: 'Update contact information' },
  records: {
    positive: {
      // Local BBInfinity relationship (UAT 5740ux was 970a952b-5838-46ca-a3a6-2385459947df, Eric A. Adamson ↔ Anne Adamson).
      id: 'a5e74665-cd8c-45db-aa21-b781d23b9f6d',
      label: 'Relationship: Michelle A. Walker ↔ Mark C. Walker (local BBInfinity)',
    },
  },
  tab: {
    id: 'f6aa1d8e-e063-4116-9835-a0f33e857722',
    // Caption is dynamic (=Page.Fields!NAME) → first tab, selected by default.
  },
  section: {
    id: '5f7b65b3-008a-4e5b-a89a-cebef6ca5ab6',
    caption: 'Contact information',
    kind: 'data-list',
    dataListId: '5df92861-001a-4b67-800f-d598f9cf334b',
    expectedFields: [
      'Contact type',
      'Contact information',
      'Type',
      'Primary',
      'Do not contact',
      'Start date',
      'End date',
    ],
  },
  actions: [
    // ── Add group (3E4D09E4) items ─────────────────────────────────────────
    {
      storyId: 4042040,
      name: 'Add > Address',
      id: 'a129fe9e-4ac0-42df-9b0c-0d4cc0dda2a9',
      caption: 'Address',
      kind: 'add-form',
      placement: { type: 'add-menu', menuCaption: 'Add' },
      expect: {
        dialogTitle: 'Add an address',
        dataFormInstanceId: 'c31a23ff-1913-4501-bd62-63474923d1bc',
        minFields: 8,
        fieldLabels: ['Type', 'Country', 'Address', 'City', 'State', 'ZIP', 'Start date'],
      },
    },
    {
      storyId: 4042041,
      name: 'Add > Email address',
      id: '185d31c6-dc72-4a74-bdd4-11f6bbb163fc',
      caption: 'Email address',
      kind: 'add-form',
      placement: { type: 'add-menu', menuCaption: 'Add' },
      expect: {
        dialogTitle: 'Add an email address',
        dataFormInstanceId: 'adc0ddba-199e-419d-a4ed-c420e7a9346e',
        minFields: 3,
        fieldLabels: ['Type', 'Email address'],
      },
    },
    {
      storyId: 4042042,
      name: 'Add > Phone number',
      id: '90577373-504a-4af3-87b0-f2959d436dfb',
      caption: 'Phone number',
      kind: 'add-form',
      placement: { type: 'add-menu', menuCaption: 'Add' },
      expect: {
        dialogTitle: 'Add a phone number',
        dataFormInstanceId: '61e266b8-aa43-4409-a83d-e6e564929352',
        minFields: 3,
        fieldLabels: ['Type', 'Number'],
      },
    },
    // ── Edit (row) — Visible/Enabled = Fields!CONTACTTYPECODE = 0/1/2 ──────
    {
      storyId: 4042043,
      name: 'Edit address',
      id: 'c2168297-1de2-4845-ac23-f42ee218a866',
      caption: 'Edit',
      kind: 'edit-form',
      placement: { type: 'row', rowMatch: { cellText: 'Address' } },
      condition: '=Fields!CONTACTTYPECODE = 0 (Address rows only)',
      expect: {
        dialogTitle: 'Edit address',
        dataFormInstanceId: '9bef22ab-496f-48fd-98fe-5be72270ef30',
        minFields: 8,
        fieldLabels: ['Type', 'Country', 'Address', 'City', 'State', 'ZIP', 'Start date'],
      },
    },
    {
      storyId: 4042044,
      name: 'Edit email address',
      id: '3f762089-b139-4630-8469-8c3c7eddd5af',
      caption: 'Edit',
      kind: 'edit-form',
      placement: { type: 'row', rowMatch: { cellText: 'Email' } },
      condition: '=Fields!CONTACTTYPECODE = 1 (Email rows only)',
      expect: {
        dialogTitle: 'Edit email address',
        dataFormInstanceId: '14c40226-2dab-49fe-b92f-c5200f0b59a9',
        minFields: 3,
        fieldLabels: ['Type', 'Email address'],
      },
    },
    {
      storyId: 4042045,
      name: 'Edit phone number',
      id: '61e4a5eb-303b-42c7-a06d-ac615a7a30ee',
      caption: 'Edit',
      kind: 'edit-form',
      placement: { type: 'row', rowMatch: { cellText: 'Phone number' } },
      condition: '=Fields!CONTACTTYPECODE = 2 (Phone number rows only)',
      expect: {
        dialogTitle: 'Edit phone number',
        dataFormInstanceId: 'debc671c-7089-4d3c-81e8-a49e32d3ed54',
        minFields: 3,
        fieldLabels: ['Type', 'Number'],
      },
    },
    // ── Delete (row) — confirmation is DECLINED by the test, nothing is deleted ─
    {
      storyId: 4042046,
      name: 'Delete address',
      id: 'd2592adf-99dd-474c-ab22-e630ae3e4327',
      caption: 'Delete',
      kind: 'delete-confirm',
      placement: { type: 'row', rowMatch: { cellText: 'Address' } },
      condition:
        '=(Fields!CONTACTTYPECODE = 0) AndAlso CurrentAppUserGrantedRecordOperation(0C2D6552 Address: Delete) — CLR action BBUI.customactions.constituent.AddressDeleteAction',
      expect: {
        promptText: 'Are you sure you want to delete this address?',
        recordOperationId: '0c2d6552-ec7f-4923-a4af-afc53114c32b',
        clrScript: 'addressdeleteaction',
      },
    },
    {
      storyId: 4042047,
      name: 'Delete email address',
      id: '8c8bc399-b871-41b6-bd82-cd45007c1cd1',
      caption: 'Delete',
      kind: 'delete-confirm',
      placement: { type: 'row', rowMatch: { cellText: 'Email' } },
      condition: '=Fields!CONTACTTYPECODE = 1 — record operation 2A7DE962 (Email Address: Delete)',
      expect: {
        promptText: 'Are you sure you want to delete this email address?',
        recordOperationId: '2a7de962-ceae-44a2-9f5d-c064096433be',
      },
    },
    {
      storyId: 4042048,
      name: 'Delete phone number',
      id: 'd51ac03e-d0da-4462-bbb7-74f9cdbffad4',
      caption: 'Delete',
      kind: 'delete-confirm',
      placement: { type: 'row', rowMatch: { cellText: 'Phone number' } },
      condition: '=Fields!CONTACTTYPECODE = 2 — record operation 9607C710 (Phone: Delete)',
      expect: {
        promptText: 'Are you sure you want to delete this phone number?',
        recordOperationId: '9607c710-462b-42a1-bf62-9b435786b3f6',
      },
    },
  ],

  // ── Deep mode (DEEP=1): create → edit → delete a marked row per contact type ──
  lifecycles: [
    {
      key: 'email',
      title: 'Email address — add / edit / delete lifecycle',
      rowType: 'Email',
      add: { storyId: 4042041, actionId: '185d31c6-dc72-4a74-bdd4-11f6bbb163fc' },
      edit: { storyId: 4042044, actionId: '3f762089-b139-4630-8469-8c3c7eddd5af' },
      delete: { storyId: 4042047, actionId: '8c8bc399-b871-41b6-bd82-cd45007c1cd1' },
      requiredFields: ['Email address'],
      fill: { 'Email address': 'chktest.{ts}@example.com', 'Copy email address to household and members': false },
      marker: 'chktest.{ts}@example.com',
      editFill: { 'Email address': 'chktest.{ts}.edited@example.com' },
      editMarker: 'chktest.{ts}.edited@example.com',
      invalid: { 'Email address': 'chktest.{ts}.invalid-no-at-sign' },
    },
    {
      key: 'phone',
      title: 'Phone number — add / edit / delete lifecycle',
      rowType: 'Phone number',
      add: { storyId: 4042042, actionId: '90577373-504a-4af3-87b0-f2959d436dfb' },
      edit: { storyId: 4042045, actionId: '61e4a5eb-303b-42c7-a06d-ac615a7a30ee' },
      delete: { storyId: 4042048, actionId: 'd51ac03e-d0da-4462-bbb7-74f9cdbffad4' },
      requiredFields: ['Number'],
      fill: { Number: '8435{digits}', 'Copy phone number to household and members': false },
      marker: '8435{digits}',
      editFill: { Number: '8436{digits}' },
      editMarker: '8436{digits}',
      invalid: { 'Start date': '99/99/9999' },
    },
    {
      key: 'address',
      title: 'Address — add / edit / delete lifecycle',
      rowType: 'Address',
      add: { storyId: 4042040, actionId: 'a129fe9e-4ac0-42df-9b0c-0d4cc0dda2a9' },
      edit: { storyId: 4042043, actionId: 'c2168297-1de2-4845-ac23-f42ee218a866' },
      delete: { storyId: 4042046, actionId: 'd2592adf-99dd-474c-ab22-e630ae3e4327' },
      requiredFields: ['Address'],
      emptySaveSeed: { City: 'CHKTEST {ts} EmptyCity' },
      fill: {
        Address: 'CHKTEST {ts} 100 Test St',
        City: 'Charleston',
        ZIP: '29401',
        'Copy address to household and members': false,
      },
      marker: 'CHKTEST {ts} 100 Test St',
      editFill: { Address: 'CHKTEST {ts} 200 Edited Ave' },
      editMarker: 'CHKTEST {ts} 200 Edited Ave',
      invalid: { Address: 'CHKTEST {ts} 100 Test St', 'End date': '99/99/9999' },
    },
  ],
};
