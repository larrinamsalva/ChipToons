import { describe, expect, it } from "vitest";
import { starterProject } from "./planner";
import { makeScene } from "./model";
import { findStoryboardScenes } from "./scene-finder";

describe("storyboard scene finder", () => {
  it("finds exact scene numbers, title, narration, dialogue and chapter without changing the project", () => {
    const p = starterProject();
    p.scenes = Array.from({ length: 15 }, (_, i) => makeScene(p.characters, i));
    p.scenes[13].title = "Find the missing wagon";
    p.scenes[13].narration = "A purple wheel";
    p.scenes[13].dialogue = "Let's help";
    p.scenes[13].chapter = "resolution";
    const original = JSON.stringify(p);
    for (const query of ["14", "#14", "Scene 14", "WAGON", "purple wheel", "let's help"]) {
      expect(findStoryboardScenes(p, query, "").map(result => result.index)).toEqual([13]);
    }
    expect(findStoryboardScenes(p, "wagon", "opening")).toEqual([]);
    expect(findStoryboardScenes(p, "wagon", "resolution")[0].index).toBe(13);
    expect(findStoryboardScenes(p, "99", "")).toEqual([]);
    expect(findStoryboardScenes(p, "", "")).toHaveLength(15);
    expect(JSON.stringify(p)).toBe(original);
  });
});
