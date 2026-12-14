import { loadGenerated } from '../load-generated';
import type { TabTestConfig } from '../types';

/**
 * Tab configs owned by this runner — generate them with src/tools/generate-tab-config.ts, which writes
 * src/config/tabs/generated/<key>.ts from the page spec (tab id/caption/Visible=, its sections and
 * sub-tabs). That folder is git-ignored (local test data) and loaded here automatically.
 */
export const tabConfigs: TabTestConfig[] = [...loadGenerated<TabTestConfig>(__dirname)];
