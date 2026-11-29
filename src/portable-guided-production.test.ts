import { describe, expect, it, vi } from "vitest";
import { starterProject } from "./planner";
import { parseBackup, validateProject } from "./model";
import { reviewedForProject, productionGuideKey, validReviewedSteps } from "./guided-production";

describe("portable guided production", () => {
  it("accepts old projects and preserves reviewed steps in JSON", () => {
    const p = starterProject();
    expect(validateProject(p).guidedReviewedSteps).toBeUndefined();
    p.guidedReviewedSteps = ["story", "preview"];
    expect(parseBackup(JSON.stringify(p)).guidedReviewedSteps).toEqual(["story", "preview"]);
    expect(validReviewedSteps([])).toBe(true);
    expect(() => validateProject({ ...p, guidedReviewedSteps: ["story", "story"] })).toThrow();
    expect(() => validateProject({ ...p, guidedReviewedSteps: ["unknown"] })).toThrow();
  });
  it("reads old progress but never overrides an explicitly saved empty list", () => {
    const getItem = vi.fn(() => '["story","music"]');
    vi.stubGlobal("localStorage", { getItem });
    try {
      expect(reviewedForProject({ id: "old" })).toEqual(["story", "music"]);
      expect(getItem).toHaveBeenCalledWith(productionGuideKey("old"));
      expect(reviewedForProject({ id: "old", guidedReviewedSteps: [] })).toEqual([]);
      expect(reviewedForProject({ id: "old", guidedReviewedSteps: ["preview"] })).toEqual(["preview"]);
    } finally { vi.unstubAllGlobals(); }
  });
});
