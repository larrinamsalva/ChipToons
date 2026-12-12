import { describe, expect, it } from "vitest";
import { guideProgress } from "./guided-production";
import { starterProject } from "./planner";
import { parseBackup, validateProject } from "./model";

describe("Make an Entire Cartoon", () => {
  it("shares reviews with the short checklist without losing extra checkpoints", () => {
    const project = starterProject();
    project.guidedReviewedSteps = ["voice"];
    expect(guideProgress(project, true).done("voice")).toBe(false);
    for (const row of guideProgress(project, true).steps)
      Object.assign(project, guideProgress(project, true).change(row.id, true));
    const restored = parseBackup(JSON.stringify(project));
    expect(guideProgress(restored, true).count).toBe(12);
    expect(guideProgress(restored, false).count).toBe(8);
    Object.assign(restored, guideProgress(restored, false).change("music", false));
    expect(guideProgress(restored, true).next?.id).toBe("voice");
    expect(guideProgress(restored, true).done("camera")).toBe(true);
    expect(() => validateProject({ ...project, episodeMilestones: ["camera", "camera"] })).toThrow();
    expect(() => validateProject({ ...project, episodeMilestones: ["unknown"] })).toThrow();
  });
});
