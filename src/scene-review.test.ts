import { describe, expect, it } from "vitest";
import { starterProject } from "./planner";
import { parseBackup, validateProject } from "./model";
import { findStoryboardScenes } from "./scene-finder";
describe("scene review tracking", () => {
  it("treats legacy scenes as pending and preserves valid review marks in backups", () => {
    const project = starterProject();
    project.scenes[0].creatorReviewed = true;
    const copy = parseBackup(JSON.stringify(project));
    expect(copy.scenes[0].creatorReviewed).toBe(true);
    expect(findStoryboardScenes(copy, "", "", "reviewed").map(x => x.index)).toEqual([0]);
    expect(findStoryboardScenes(copy, "", "", "pending")).toHaveLength(copy.scenes.length - 1);
    expect(findStoryboardScenes(copy, "1", "", "pending")).toEqual([]);
    expect(() => validateProject({ ...project, scenes: project.scenes.map((s, i) => i === 0 ? { ...s, creatorReviewed: "yes" } : s) })).toThrow();
  });
});
