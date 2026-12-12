import { describe, expect, it } from "vitest";
import { sunroomStoryboard } from "./sunroom-story";
import { frameAt, sceneFramesAt, stageCameraAt } from "./timeline";
import { totalDuration, validateProject } from "./model";
import { handAt } from "./interaction-motion";
import { validLocation } from "./world-model";

describe("The Sneezing Book", () => {
  it("round-trips the set, editable moves and script and resamples in any order", () => {
    const p = sunroomStoryboard();
    const reopened = validateProject(JSON.parse(JSON.stringify(p)));
    expect(totalDuration(p)).toBe(75);
    expect(p.scenes.flatMap(s => s.script!.lines)).toHaveLength(17);
    expect(p.scenes[0].sunroom).toBe("day");
    for (const t of [64, 46.3, 38, 22.8, .5, 3, 46.3]) {
      const { scene, localTime, index } = frameAt(p, t);
      const frames = sceneFramesAt(p, scene, localTime);
      expect(sceneFramesAt(reopened, reopened.scenes[index], localTime)).toEqual(frames);
      expect(stageCameraAt(p, scene, localTime).shotId).toBeDefined();
    }
    const layout = { description: "Moonlight", background: "classroom", gentleDepth: true, elements: [], camera: "wide" };
    expect(validLocation({ ...layout, sunroom: "night" })).toBe(true);
    expect(validLocation({ ...layout, sunroom: "invalid" })).toBe(false);
    p.scenes[0].sunroom = "unsupported" as "day";
    expect(() => validateProject(p)).toThrow();
  });
  it("leaves room for both speakers in the face and book shots", () => {
    const p = sunroomStoryboard();
    for (const t of [6.1, 19, 23, 25.5, 29.6, 47, 48.8, 53.2, 59]) {
      const { scene, localTime } = frameAt(p, t);
      const f = sceneFramesAt(p, scene, localTime);
      const camera = stageCameraAt(p, scene, localTime, false, f);
      for (const actor of scene.elements.filter(e => e.characterId)) {
        const pose = f.get(actor.id)!;
        // These two workshop heads extend 211 local units above the feet
        // and about 45 units to either side.
        expect((pose.y - 211 * pose.scale - camera.y) * camera.zoom + 225).toBeGreaterThan(3);
        expect((Math.abs(pose.x - camera.x) + 45 * pose.scale) * camera.zoom).toBeLessThan(400);
      }
    }
  });
  it("waves with the outside hand when the other face is close", () => {
    const p = sunroomStoryboard();
    const actor = p.scenes[0].elements.find(e => e.characterId)!;
    const left = p.characters[0].puppet!.parts.find(part => part.role === "leftArm")!;
    const right = p.characters[0].puppet!.parts.find(part => part.role === "rightArm")!;
    const maximum = (id: string) => Math.max(...actor.animation!.keyframes
      .filter(k => k.time > 4.3).map(k => Math.abs(k.joints?.[id]?.angle ?? 0)));
    expect(maximum(left.id)).toBeGreaterThan(90);
    expect(maximum(right.id)).toBeLessThan(25);
  });
  it("lifts the book, keeps the shared transfer within reach and returns it to the table", () => {
    const p = sunroomStoryboard();
    const s = p.scenes[1], action = s.interactions![0], transfer = action.transfer!;
    const book = s.elements.find(e => e.id === action.objectId)!;
    const sample = (t: number) => sceneFramesAt(p, s, t);
    expect(sample(4).get(book.id)!.y).toBeLessThan(book.y - 18);
    const f = sample(transfer.time);
    const hands = [action, transfer].map(({ actorId, grip }) => {
      const actor = s.elements.find(e => e.id === actorId)!;
      return handAt(p.characters.find(c => c.id === actor.characterId), actor, f.get(actor.id)!, grip);
    });
    expect(Math.hypot(hands[0].x - hands[1].x, hands[0].y - hands[1].y)).toBeLessThan(6);
    expect(f.get(book.id)!.heldBy).toBe(transfer.actorId);
    expect(sample(14).get(book.id)).toMatchObject({ x: book.x, y: book.y });
  });
});
