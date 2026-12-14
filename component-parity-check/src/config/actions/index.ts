import { loadGenerated } from '../load-generated';
import type { ActionTestConfig } from '../types';

/**
 * Action configs owned by this runner — generate them with src/tools/generate-action-config.ts, which
 * writes src/config/actions/generated/<key>.ts from the page spec (placement, execution type and its
 * ids, Visible= / Enabled= / DefaultAction, post-action events). That folder is git-ignored (local
 * test data) and loaded here automatically.
 */
export const actionConfigs: ActionTestConfig[] = [...loadGenerated<ActionTestConfig>(__dirname)];
