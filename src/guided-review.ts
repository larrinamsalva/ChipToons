import type { Project } from "./model";
import { productionReadiness } from "./readiness";
import type { ReadinessIssue } from "./readiness";

// Content suggestions only: actual browser support and device-specific export
// limits remain the responsibility of Finish My Cartoon.
export function guidedReviewIssues(project: Project): ReadinessIssue[] {
  return productionReadiness(project, 120, true)
    .filter(issue => !issue.id.startsWith("limit:") && ["scene", "voices", "captions"].includes(issue.action))
    .sort((a, b) => Number(b.blocking) - Number(a.blocking) ||
      (a.sceneIndex ?? Number.MAX_SAFE_INTEGER) - (b.sceneIndex ?? Number.MAX_SAFE_INTEGER));
}
