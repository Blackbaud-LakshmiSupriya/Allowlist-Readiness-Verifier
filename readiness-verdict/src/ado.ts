/**
 * Azure DevOps access for readiness-verdict. Everything is re-exported from form-lifecycle-check's client so
 * there is exactly one place in the repo that knows the REST shapes and the `ADO_PAT` handling.
 * resolve.ts only ever reads (fetchWorkItems / fetchChildIds); posting lives in post.ts.
 */
export { ADO_ORG, ADO_PROJECT, fetchChildIds, fetchWorkItems, parseStory } from '../../form-lifecycle-check/src/tools/ado';
export type { ParsedStory, WorkItem } from '../../form-lifecycle-check/src/tools/ado';
