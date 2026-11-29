import { newAudioClip } from "./production";
import { builtInSound } from "./sounds";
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

describe("shared artwork and cast review", () => {
  it("reopens scenes using a changed character, but not other scenes", () => {
    const p = starterProject();
    const cast = p.characters[0];
    p.scenes[0].elements = p.scenes[0].elements.filter(e => e.characterId === cast.id);
    p.scenes[1].elements = p.scenes[1].elements.filter(e => e.characterId !== cast.id);
    p.scenes[0].creatorReviewed = true;
    p.scenes[1].creatorReviewed = true;
    const next = { ...p, characters: p.characters.map(c => c.id === cast.id ? { ...c, shirt: "#123456" } : c) };
    const result = reopenEditedSceneReviews(p, next);
    expect(result.scenes[0].creatorReviewed).toBe(false);
    expect(result.scenes[1].creatorReviewed).toBe(true);
  });
  it("reopens only scenes referencing edited image sources, including frame sequences", () => {
    const p = starterProject();
    p.scenes[0].creatorReviewed = true;
    p.scenes[1].creatorReviewed = true;
    p.assets = [{ id: "test-image", name: "Image", type: "image", mime: "image/png", dataUrl: "old" }];
    p.scenes[0].elements[0].frameSequence = { fps: 2, assetIds: ["test-image", "another"] };
    const next = { ...p, assets: p.assets.map(asset => ({ ...asset, dataUrl: "new" })) };
    const result = reopenEditedSceneReviews(p, next);
    expect(result.scenes[0].creatorReviewed).toBe(false);
    expect(result.scenes[1].creatorReviewed).toBe(true);
    const unused = { ...p, assets: [...p.assets, { ...p.assets[0], id: "unused" }] };
    expect(reopenEditedSceneReviews(p, unused)).toBe(unused);
  });
  it("does not reopen reviews for equivalent cloned artwork or character data", () => {
    const p = starterProject();
    p.scenes[0].creatorReviewed = true;
    const next = { ...p, characters: structuredClone(p.characters), assets: structuredClone(p.assets) };
    expect(reopenEditedSceneReviews(p, next)).toBe(next);
  });
});

describe("episode-wide audio review", () => {
  function reviewedAudioProject() {
    const p = starterProject();
    p.scenes[0].creatorReviewed = true;
    p.scenes[1].creatorReviewed = true;
    const source = builtInSound("notice");
    p.audioAssets = [source];
    const clip = newAudioClip(p, source, "music", 0);
    p.audioClips = [clip];
    return p;
  }
  it("reopens only scenes overlapping a changed global clip", () => {
    const p = reviewedAudioProject();
    const next = { ...p, audioClips: p.audioClips.map(c => ({ ...c, volume: 0.2 })) };
    const result = reopenEditedSceneReviews(p, next);
    expect(result.scenes[0].creatorReviewed).toBe(false);
    expect(result.scenes[1].creatorReviewed).toBe(true);
  });
  it("reopens both old and new overlapping scenes when episode music is moved", () => {
    const p = reviewedAudioProject();
    const next = { ...p, audioClips: p.audioClips.map(c => ({ ...c, start: p.scenes[0].duration })) };
    const result = reopenEditedSceneReviews(p, next);
    expect(result.scenes[0].creatorReviewed).toBe(false);
    expect(result.scenes[1].creatorReviewed).toBe(false);
  });
  it("reopens scenes referencing a changed shared audio source", () => {
    const p = reviewedAudioProject();
    const next = { ...p, audioAssets: p.audioAssets.map(a => ({ ...a, name: "Revised recording" })) };
    const result = reopenEditedSceneReviews(p, next);
    expect(result.scenes[0].creatorReviewed).toBe(false);
    expect(result.scenes[1].creatorReviewed).toBe(true);
  });
  it("reopens all reviewed scenes after mixer edits, preserving equivalent clones", () => {
    const p = reviewedAudioProject();
    const equal = { ...p, mixer: { ...p.mixer }, audioClips: structuredClone(p.audioClips) };
    expect(reopenEditedSceneReviews(p, equal)).toBe(equal);
    const next = { ...p, mixer: { ...p.mixer, master: 0.3 } };
    const result = reopenEditedSceneReviews(p, next);
    expect(result.scenes[0].creatorReviewed).toBe(false);
    expect(result.scenes[1].creatorReviewed).toBe(false);
  });
  it("reopens reviews when scene order changes the music heard", () => {
    const p = reviewedAudioProject();
    const next = { ...p, scenes: [p.scenes[1], p.scenes[0], ...p.scenes.slice(2)] };
    const result = reopenEditedSceneReviews(p, next);
    expect(result.scenes[0].creatorReviewed).toBe(false);
    expect(result.scenes[1].creatorReviewed).toBe(false);
  });
});
