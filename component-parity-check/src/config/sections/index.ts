import { loadGenerated } from '../load-generated';
import type { FeatureConfig } from '../types';

/**
 * Section configs owned by this runner. src/tools/generate-section-config.ts writes them to the git-ignored
 * ./generated/ folder (loaded automatically); hand-written shared ones go here and are listed below. Only
 * `section.storyId` matters for selection; `actions` stays empty (section parity never invokes them).
 *
 * Example (src/config/sections/addresses.ts):
 *
 *   export const addresses: FeatureConfig = {
 *     key: 'constituent-addresses',
 *     title: 'Constituent — Addresses section',
 *     page: { id: '<page guid>', name: 'Constituent' },
 *     records: { positive: { id: '<record guid>', label: 'Robert Hernandez' } },
 *     tab: { id: '<tab guid>', caption: 'Contact' },
 *     section: { id: '<section guid>', storyId: 4012345, caption: 'Addresses', kind: 'data-list', dataListId: '<data list guid>' },
 *     actions: [],
 *   };
 */
export const sectionConfigs: FeatureConfig[] = [...loadGenerated<FeatureConfig>(__dirname)];
