import { describe, expect, it } from "vitest";
import { starterProject } from "./planner";
import { reopenEditedSceneReviews } from "./scene-review";
describe("edited scene reviews", () => {
  it("reopens only changed reviewed scenes and leaves inputs unchanged", () => {
    const p = starterProject();
    p.scenes[0].creatorReviewed = true;
    p.scenes[1].creatorReviewed = true;
    const next = { ...p, scenes: p.scenes.map((s, i) => i === 0 ? { ...s, title: "Edited opening" } : s) };
    const result = reopenEditedSceneReviews(p, next);
    expect(result.scenes[0].creatorReviewed).toBe(false);
    expect(result.scenes[1].creatorReviewed).toBe(true);
    expect(next.scenes[0].creatorReviewed).toBe(true);
  });
  it("preserves manual marks and scene identities during reorder", () => {
    const p = starterProject();
    const marked = { ...p, scenes: p.scenes.map((s, i) => i === 0 ? { ...s, creatorReviewed: true } : s) };
    expect(reopenEditedSceneReviews(p, marked)).toBe(marked);
    const reordered = { ...marked, scenes: [...marked.scenes].reverse() };
    expect(reopenEditedSceneReviews(marked, reordered)).toBe(reordered);
  });
  it("reopens a scene for changed captions without touching other reviewed scenes", () => {
    const p = starterProject();
    p.scenes[0].creatorReviewed = true;
    p.scenes[1].creatorReviewed = true;
    const next = { ...p, captions: [...p.captions, { id: "test-caption", sceneId: p.scenes[1].id, start: 0, end: 1, text: "Hello" }] };
    const result = reopenEditedSceneReviews(p, next);
    expect(result.scenes[0].creatorReviewed).toBe(true);
    expect(result.scenes[1].creatorReviewed).toBe(false);
  });
});
