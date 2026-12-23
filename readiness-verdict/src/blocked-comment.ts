export interface DataBlockedReport {
  storyId: number;
  guid: string;
  checkedAt: string;
  reason: string;
  manualSteps?: string[];
}

interface ResolvedStory {
  storyId?: number;
  guid?: string | null;
  kind?: string;
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function renderDataBlockedComment(story: number, resolved: ResolvedStory, report: DataBlockedReport): string {
  if (resolved.storyId !== story || report.storyId !== story) {
    throw new Error('data-blocked report and resolve.json must belong to the requested story');
  }
  if (!['action', 'tab', 'section', 'add', 'edit', 'delete'].includes(resolved.kind ?? '')) {
    throw new Error('data-blocked status requires a supported resolved component');
  }
  if (typeof resolved.guid !== 'string' || !resolved.guid || typeof report.guid !== 'string' ||
      report.guid.toLowerCase() !== resolved.guid.toLowerCase()) {
    throw new Error('data-blocked report must match the resolved component GUID');
  }
  if (typeof report.checkedAt !== 'string' || !Number.isFinite(Date.parse(report.checkedAt))) {
    throw new Error('data-blocked report must have a valid check time');
  }
  if (typeof report.reason !== 'string' || !report.reason.trim()) {
    throw new Error('data-blocked report must explain the data blocker');
  }
  if (report.manualSteps !== undefined &&
      (!Array.isArray(report.manualSteps) || report.manualSteps.some((step) => typeof step !== 'string' || !step.trim()))) {
    throw new Error('data-blocked manual steps must be nonempty strings');
  }
  const steps = report.manualSteps?.length
    ? `<p><b>Manual data setup</b></p><ol>${report.manualSteps.map((step) => `<li>${escapeHtml(step)}</li>`).join('')}</ol>`
    : '';
  return `<h3>Not tested — local test data blocked</h3>` +
    `<p>${escapeHtml(report.reason)}</p>` +
    `<p>For this attempt, Classic and SKY UX were not run; readiness has not been determined.</p>` +
    steps +
    `<p><small><i>This comment was generated and posted by the allowlist-readiness verification agent.</i></small></p>`;
}
