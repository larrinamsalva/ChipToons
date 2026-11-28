import { describe, expect, it } from "vitest";
import { starterProject } from "./planner";
import { guidedReviewIssues } from "./guided-review";

describe("guided scene content review", () => {
  it("finds narration without recorded audio and leaves the project unchanged", () => {
    const project = starterProject();
    project.scenes[0].narration = "Hello there";
    const original = JSON.stringify(project);
    const issues = guidedReviewIssues(project);
    expect(issues).toEqual(expect.arrayContaining([expect.objectContaining({ id: `voice:${project.scenes[0].id}`, sceneIndex: 0, action: "voices", blocking: false })]));
    expect(JSON.stringify(project)).toBe(original);
  });
  it("prioritizes blocking artwork problems and omits device-specific checks", () => {
    const project = starterProject();
    project.scenes[0].elements[0].assetId = "missing-art";
    project.scenes[0].duration = 121;
    const issues = guidedReviewIssues(project);
    expect(issues[0]).toMatchObject({ id: `art:${project.scenes[0].id}`, blocking: true });
    expect(issues.some(issue => issue.id === "browser" || issue.id.startsWith("limit:"))).toBe(false);
  });
});
