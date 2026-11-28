import { describe, expect, it } from "vitest";
import { nextProductionStep, parseReviewedSteps, productionGuideKey, PRODUCTION_STEPS } from "./guided-production";
describe("guided production checklist", () => {
  it("uses eight ordered unique steps and suggests the first unfinished step", () => {
    expect(new Set(PRODUCTION_STEPS.map(step => step.id)).size).toBe(8);
    expect(nextProductionStep([])?.id).toBe("story");
    expect(nextProductionStep(["story", "world"])?.id).toBe("characters");
    expect(nextProductionStep(PRODUCTION_STEPS.map(step => step.id))).toBeUndefined();
  });
  it("ignores invalid, duplicate and unknown stored values", () => {
    expect(parseReviewedSteps('["music","bad","story","story"]')).toEqual(["story","music"]);
    expect(parseReviewedSteps("broken")).toEqual([]);
    expect(parseReviewedSteps("{}")).toEqual([]);
    expect(parseReviewedSteps(null)).toEqual([]);
    expect(productionGuideKey("a")).not.toBe(productionGuideKey("b"));
  });
});
