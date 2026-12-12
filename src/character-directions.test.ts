import { describe, expect, it } from "vitest";
import { directCharacter, readDirections } from "./character-directions";
import { littleFixersArticulatedWorkshop } from "./little-fixers-articulated-workshop";
import { puppetFootSoleAt } from "./cinematic-gait";
import { handAt } from "./interaction-motion";
import { validateProject } from "./model";
import { sceneFramesAt } from "./timeline";
import { addWorkshopSeat } from "./workshop-seating-stage";
import { presetAnimation } from "./presets";

function setup() {
  const project = littleFixersArticulatedWorkshop();
  const scene = project.scenes[0];
  scene.interactions = [];
  const [a, b] = scene.elements.filter(e => e.characterId);
  a.animation = b.animation = undefined;
  a.x = 175;
  const book = scene.elements.find(e => e.prop === "book")!;
  scene.elements.find(e => e.prop === "table")!.x = book.x;
  return { project, scene, a, b, book, rig: project.characters[0].puppet! };
}

describe("local character directions", () => {
  it("resolves whole clauses, never guesses or truncates an unsupported action", () => {
    expect(readDirections("Run across the garden, stop suddenly and look surprised.").map(c => c.move))
      .toEqual(["run", "rest", "feel"]);
    expect(() => readDirections("wave and do a cartwheel")).toThrow(/cartwheel/);
    expect(() => readDirections("hug a friend")).toThrow(/hug/);
    expect(() => readDirections("smile while spinning")).toThrow();
    const { project, scene, a } = setup();
    expect(() => directCharacter(project, scene, a.id, readDirections("pick up a teddy"))).toThrow(/teddy/);
    expect(() => directCharacter(project, scene, a.id, readDirections("pick up the book"))).toThrow(/reach/);
    expect(() => directCharacter(project, { ...scene, duration: 1 }, a.id, readDirections("dance"))).toThrow(/seconds/);
  });

  it.each([false, true])("plants a customized leg chain on both sides (mirrored %s)", flip => {
    const { project, scene, a, rig } = setup();
    a.flip = flip;
    const foot = rig.parts.find(p => p.role === "leftFoot")!;
    const shin = rig.parts.find(p => p.role === "leftShin")!;
    shin.id = foot.parentId = "myKnee";
    for (const part of rig.parts) if (part.role.endsWith("Shin")) part.y = 23;
    const next = directCharacter(project, scene, a.id, readDirections("walk right, wave, smile"), { camera: true });
    project.scenes = [next];
    const restored = validateProject(JSON.parse(JSON.stringify(project)));
    const actor = next.elements.find(e => e.id === a.id)!;
    const before = { ...a, animation: presetAnimation(a, scene.duration, "walk", 0, 3, rig) };
    // Compare both gaits on exactly the same horizontal trajectory.
    before.animation.keyframes = actor.animation!.keyframes.filter(k => k.time <= 3)
      .map(({ x, time }) => {
        const old = before.animation.keyframes[Math.round(time * 4)];
        return { ...old, time, x };
      });
    const previous = { ...scene, elements: scene.elements.map(e => e.id === a.id ? before : e) };
    const count = Math.ceil(120 / a.scale / (40 * .44)) + 1;
    const drift = (old: boolean) => {
      const take = old ? previous : next;
      let maxX = 0, maxY = 0;
      for (let step = 0; step < count; step++) {
        const plant = rig.parts.find(p => p.role === (step % 2 ? "leftFoot" : "rightFoot"))!;
        const xs: number[] = [], ys: number[] = [];
        for (let i = 0; i <= 12; i++) {
          const t = 3 * (step + i / 12) / count;
          const f = sceneFramesAt(project, take, t).get(a.id)!;
          const sole = puppetFootSoleAt(rig, a, f, plant);
          xs.push(sole.x); ys.push(sole.y);
        }
        maxX = Math.max(maxX, Math.max(...xs) - Math.min(...xs));
        maxY = Math.max(maxY, Math.max(...ys) - Math.min(...ys));
      }
      return { maxX, maxY };
    };
    const old = drift(true), now = drift(false);
    expect(now.maxX).toBeLessThan(.4);
    expect(now.maxY).toBeLessThan(.6);
    expect(now.maxX).toBeLessThan(old.maxX);
    for (const t of [1.2, 0, 2.966, 1.2, 3.5, 6])
      expect(sceneFramesAt(restored, restored.scenes[0], t)).toEqual(sceneFramesAt(project, next, t));
  });

  it("preserves the source, attaches the book and hands it over on real scene frames", () => {
    const { project, scene, a, b, book } = setup();
    const saved = JSON.stringify(project);
    const next = directCharacter(project, scene, a.id, readDirections(
      "Walk over to the table, pick up the book and smile. Hand it over."));
    expect(JSON.stringify(project)).toBe(saved);
    const action = next.interactions![0];
    for (const [actor, t, grip] of [[a, action.attach + .5, action.grip],
      [b, action.transfer!.time + .1, action.transfer!.grip]] as const) {
      const frames = sceneFramesAt(project, next, t);
      const held = frames.get(book.id)!;
      expect(held.heldBy).toBe(actor.id);
      const point = handAt(project.characters.find(c => c.id === actor.characterId), actor, frames.get(actor.id)!, grip);
      expect(held.x).toBeCloseTo(point.x, 6);
      expect(held.y).toBeCloseTo(point.y, 6);
    }
    expect(() => directCharacter(project, next, a.id, readDirections("wave"), { replace: true })).toThrow(/timed prop/);
    validateProject({ ...project, scenes: [next] });
  });

  it("keeps the folded knees while listening, then stands and celebrates", () => {
    const { scene, project, a } = setup();
    const seated = addWorkshopSeat(scene, a, "bench").scene;
    const next = directCharacter(project, seated, a.id, readDirections(
      "Sit beside your friend and listen while they talk, wave, stand up, dance happily while the music plays."));
    const value = (t: number) => sceneFramesAt(project, next, t).get(a.id)!;
    expect(value(3).joints?.leftShin.angle).toBeCloseTo(63);
    expect(value(5).joints?.leftShin.angle).toBeCloseTo(63);
    expect(value(9).pose).toBe("standing");
    expect(value(9).emotion).toBe("excited");
    expect(() => directCharacter(project, next, a.id, readDirections("jump"))).toThrow(/replacement/);
    validateProject({ ...project, scenes: [next] });
  });
});
