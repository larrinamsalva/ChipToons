import { MAX_TRACK_KEYS } from "./animation-model";
import type { ElementKeyframe } from "./animation-model";
import { contactWalk } from "./contact-walk";
import { interactionCharacter, interactionIssue, storyObject } from "./interaction-model";
import type { Interaction } from "./interaction-model";
import { uid } from "./model";
import type { Emotion, Project, Scene, SceneElement } from "./model";
import { actionsForPuppet, presetAnimation } from "./presets";
import { clamp, elementAt, elementBase, roundTime } from "./timeline";
import { canSeatWorkshopRig, isSeatFurniture, seatWorkshopAtFurniture } from "./workshop-seating-stage";

const motions = {
  "wave": "wave", "wave goodbye": "wave", "wave hello": "wave",
  "nod": "nod", "shake your head": "shake", "jump": "jump", "point": "point",
  "sit": "sit", "sit down": "sit", "sit beside your friend": "sit",
  "stand": "stand", "stand up": "stand", "dance": "dance",
  "dance happily": "dance", "dance happily while the music plays": "dance",
  "cheer": "celebrate", "celebrate": "celebrate",
  "stop": "rest", "stop suddenly": "rest", "wait": "rest", "breathe": "breathe",
  "listen": "listen", "listen while they talk": "listen",
  "give it to your friend": "give", "hand it over": "give", "share it": "give",
  "put it down": "release", "set it down": "release",
} as const;
const feelings = {
  smile: "happy", happy: "happy", sad: "sad", surprised: "surprised",
  excited: "excited", calm: "calm", worried: "worried",
} as const;
type Pace = "walk" | "jog" | "run" | "tiptoe";
type Move = typeof motions[keyof typeof motions] | Pace | "pickup" | "feel";
export interface Direction {
  label: string;
  move: Move;
  seconds: number;
  emotion?: Emotion;
  target?: string;
}
const defaults: Record<Move, number> = {
  wave: 2, nod: 1.5, shake: 1.5, jump: 1.5, point: 1.5, sit: 2, stand: 2,
  dance: 3, celebrate: 2, rest: .6, breathe: 2, listen: 2, give: 2,
  release: 1, walk: 3, jog: 2.5, run: 2, tiptoe: 3.5, pickup: 1.4, feel: 1,
};

function parseClause(label: string): Direction {
  const words = label.toLowerCase().replace(/\s+/g, " ");
  const expression = words.replace(/^look /, "");
  if (Object.hasOwn(feelings, expression) && (words === "smile" || expression !== "smile"))
    return { label, move: "feel", seconds: defaults.feel, emotion: feelings[expression as keyof typeof feelings] };
  if (Object.hasOwn(motions, words)) {
    const move = motions[words as keyof typeof motions];
    return { label, move, seconds: defaults[move] };
  }
  const travel = /^(walk|jog|run|tiptoe)(?: (left|right|across(?: the (?:garden|room|stage))?|(?:over )?to (?:the )?[a-z -]+))?$/.exec(words);
  if (travel) {
    const move = travel[1] as Pace;
    const target = (travel[2] || "across").replace(/^(?:over )?to (?:the )?/, "").replace(/^across the .+$/, "across");
    return { label, move, seconds: defaults[move], target };
  }
  const pickup = /^(?:pick up|lift) (?:the |a )?([a-z -]+)$/.exec(words);
  if (pickup) return { label, move: "pickup", target: pickup[1], seconds: defaults.pickup };
  throw new Error("I don't know how to animate “" + label + "” yet. Change that part and try again.");
}

/** Match complete clauses only. Never strip an unknown verb or guess an object. */
export function readDirections(input: string): Direction[] {
  const clauses = input.split(/[,.;!\n]+|\b(?:and then|and|then)\b/i).map(s => s.trim()).filter(Boolean);
  if (!clauses.length || clauses.length > 12 || input.length > 500)
    throw new Error("Write one to twelve short actions, separated by commas.");
  return clauses.map(parseClause);
}

function unique(items: SceneElement[], label: string) {
  if (items.length !== 1) throw new Error("This action needs exactly one " + label + " in the scene.");
  return items[0];
}
function stationary(item: SceneElement) {
  if (item.motion !== "still" || item.animation?.keyframes.length || item.backdrop || item.opacity === 0)
    throw new Error("Choose a visible, still prop with no motion keys.");
  return item;
}
function named(scene: Scene, name: string, portable: boolean) {
  return stationary(unique(scene.elements.filter(item => !item.characterId &&
    (!portable || storyObject(item)) && (item.prop?.replaceAll("-", " ") === name ||
    item.name?.toLowerCase() === name)), (portable ? "movable " : "") + name));
}
function hand(actor: SceneElement, x: number) {
  return { hand: (x > actor.x) !== actor.flip ? "right" as const : "left" as const, x: 0, y: 0 };
}

export interface DirectionOptions { energy: number; speed: number; camera: boolean; replace: boolean }

/** Build a detached draft. Commit only after the complete project passes validation. */
export function directCharacter(project: Project, original: Scene, actorId: string, cues: Direction[],
  { energy = 1, speed = 1, camera = false, replace = false }: Partial<DirectionOptions> = {}) {
  if (!(speed >= .5 && speed <= 2 && energy >= .5 && energy <= 1.25) || !cues.length ||
      cues.some(c => !Number.isFinite(c.seconds) || c.seconds < .3 || c.seconds > 60))
    throw new Error("Give each action between 0.3 and 60 seconds.");
  const source = original.elements.find(e => e.id === actorId && interactionCharacter(e));
  const character = project.characters.find(c => c.id === source?.characterId);
  if (!source || !character || source.assetId || character.assetId)
    throw new Error("Choose a drawn shape or a jointed puppet. Whole pictures need parts in Puppet Maker first.");
  if (source.flipY || source.opacity === 0)
    throw new Error("Choose a visible, upright character.");
  if (!replace && (source.animation?.keyframes.length || source.motion !== "still"))
    throw new Error("This actor already moves. Confirm replacement or choose a still actor.");
  if (original.interactions?.some(i => i.actorId === actorId || i.transfer?.actorId === actorId))
    throw new Error("This character already uses a timed prop. Edit that interaction or try a different scene.");
  const rig = character.puppet;
  let actor: SceneElement = { ...source, animation: undefined, motion: "still", pose: "standing" };
  let scene = original;
  const keys = new Map<number, ElementKeyframe>();
  const actions: Interaction[] = [];
  let held: Interaction | undefined;
  let seated: ElementKeyframe | undefined;
  let time = 0;
  const span = roundTime(cues.reduce((n, cue) => n + roundTime(cue.seconds / speed), 0));
  if (span > scene.duration)
    throw new Error("These actions need " + span + " seconds. Shorten a step or extend the scene.");
  const still = (at: number): ElementKeyframe => ({
    ...elementBase(actor), ...seated, id: uid(), easing: "linear", time: at, emotion: actor.emotion,
  });
  for (const cue of cues) {
    const { move } = cue;
    const length = roundTime(cue.seconds / speed);
    const end = roundTime(time + length);
    if (seated && !["listen", "rest", "feel", "wave", "stand", "nod"].includes(move))
      throw new Error("Stand up before the next action.");
    if (held && !["rest", "feel", "listen", "give", "release", "walk", "tiptoe"].includes(move))
      throw new Error("Set the object down before using both hands.");
    if (move === "feel") {
      if (rig && !rig.face) throw new Error("Choose a puppet with an expressive face.");
      actor = { ...actor, emotion: cue.emotion! };
    }
    keys.set(time, still(time));
    if (move === "walk" || move === "run" || move === "jog" || move === "tiptoe") {
      const target = cue.target!;
      const sign = target === "left" ? -1 : target === "right" ? 1 : actor.x < 400 ? 1 : -1;
      const destination = ["left", "right", "across"].includes(target) ? undefined : named(scene, target, false);
      const x = destination ? destination.x + (actor.x <= destination.x ? -1 : 1) * 76 * actor.scale :
        target === "across" ? (sign > 0 ? 650 : 150) : actor.x + sign * 120;
      if (x < 45 || x > 755 || Math.abs(x - actor.x) < 5)
        throw new Error("Move the actor or destination away from the edge and allow room for steps.");
      const blocker = scene.elements.find(e => e.id !== actor.id && e.id !== destination?.id &&
        (interactionCharacter(e) || e.prop === "door" || e.prop === "table") &&
        !e.sceneryDepth && e.motion === "still" && !e.animation?.keyframes.length &&
        Math.abs(e.y - actor.y) < 34 && e.x > Math.min(actor.x, x) && e.x < Math.max(actor.x, x));
      if (blocker) throw new Error("A character or piece of furniture is in the way. Clear a path first.");
      if (!rig && move !== "walk") throw new Error("This pace needs a puppet with knees and feet.");
      const path = rig ? contactWalk(actor, rig, x, time, length, energy, move) :
        [{ ...still(time), pose: "walking" as const, gesture: "walk" as const }, { ...still(end), x }];
      for (const key of path) {
        if (held && key.joints) for (const part of rig!.parts)
          if (part.role.startsWith(held.grip.hand) && /Arm|Hand|Forearm/.test(part.role)) delete key.joints[part.id];
        keys.set(key.time, key);
      }
      actor = { ...actor, x };
    } else if (move === "pickup") {
      const item = named(scene, cue.target!, true);
      if (scene.interactions?.some(i => i.objectId === item.id) || actions.some(i => i.objectId === item.id))
        throw new Error("This object already has a timed action. Choose a free prop.");
      if (Math.abs(item.x - actor.x) > actor.scale * 111 || Math.abs(item.y - actor.y) > actor.scale * 185)
        throw new Error("Move the prop within reach or walk to it first.");
      if (rig && !rig.parts.some(p => p.role === hand(actor, item.x).hand + "Arm"))
        throw new Error("Add an arm on the object's side in Puppet Maker.");
      held = { id: uid(), kind: "pickup", actorId, objectId: item.id, start: time,
        attach: roundTime(time + length * .68), finish: scene.duration, grip: hand(actor, item.x) };
      actions.push(held);
    } else if (move === "give" || move === "release") {
      if (!held) throw new Error("Start with “pick up the book” or choose another movable prop.");
      const item = scene.elements.find(i => i.id === held!.objectId)!;
      const side = (held.grip.hand === "right") !== actor.flip ? 1 : -1;
      if (move === "give") {
        const other = unique(scene.elements.filter(e => interactionCharacter(e) && e.id !== actorId), "friend");
        const friend = project.characters.find(c => c.id === other.characterId);
        if (other.assetId || friend?.assetId || other.motion !== "still" ||
            other.animation?.keyframes.some(k => k.x !== other.x || k.y !== other.y) ||
            Math.abs(other.x - actor.x) > 106 * (actor.scale + other.scale) || Math.abs(other.y - actor.y) > 55 ||
            hand(actor, other.x).hand !== held.grip.hand)
          throw new Error("Place a still friend within reach, on the same side as the object.");
        const palm = hand(other, actor.x).hand;
        const arm = friend?.puppet?.parts.find(part => part.role === palm + "Arm");
        if (friend?.puppet && (!arm || other.animation?.keyframes.some(k => k.joints?.[arm.id])))
          throw new Error("The receiving arm must be free for a handoff.");
        held.kind = "give";
        held.transfer = { actorId: other.id, grip: hand(other, actor.x), time: roundTime(time + length * .45) };
      } else held.kind = "put";
      held.release = { time: roundTime(end - Math.min(.3, length / 4)),
        position: { x: clamp(actor.x + side * Math.min(76 * actor.scale, Math.abs(item.x - source.x)), 0, 800),
          y: clamp(item.y, 0, 450) } };
      held.finish = end;
      held = undefined;
    } else if (move === "breathe") {
      if (!rig?.parts.some(p => p.role === "torso")) throw new Error("Breathing needs a torso joint.");
      const torso = rig.parts.find(p => p.role === "torso")!;
      const key = still(roundTime(time + length / 2));
      key.joints = { [torso.id]: { x: 0, y: -1.3 * energy, angle: 0 } };
      for (const p of rig.parts) if (/Leg$/.test(p.role) && p.parentId === torso.id)
        key.joints[p.id] = { x: 0, y: 1.3 * energy, angle: 0 };
      keys.set(key.time, key);
    } else if (move !== "rest" && move !== "feel") {
      const action = move === "listen" ? "nod" : move;
      if (rig && !actionsForPuppet(rig).some(([id]) => id === action))
        throw new Error("This puppet is missing parts for “" + cue.label + "”.");
      if (move === "stand" && !seated) throw new Error("Sit down before standing up.");
      if (move === "sit") {
        if (!canSeatWorkshopRig(rig)) throw new Error("Choose a full Workshop Character to sit on a chair or bench.");
        const seat = unique(scene.elements.filter(isSeatFurniture), "chair or bench");
        const aligned = seatWorkshopAtFurniture({ ...scene, duration: Math.max(3, scene.duration),
          elements: scene.elements.map(e => e.id === actorId ? actor : e) }, actor.id, seat.id, rig);
        const placed = aligned.elements.find(e => e.id === actorId)!;
        if (time && Math.hypot(placed.x - actor.x, placed.y - actor.y) > 1)
          throw new Error("Start with sit down so the character can line up with the seat.");
        actor = { ...actor, x: placed.x, y: placed.y };
        scene = { ...scene, elements: scene.elements.map(e => e.id === seat.id ? { ...e, sceneryDepth: "behind" } : e) };
      }
      // A close pair should wave away from the other face. Mirror the
      // gesture on a symmetric workshop rig without flipping the character,
      // disturbing their eye line or changing an existing animation.
      const near = (side: number) => scene.elements.some(e => {
        if (e.id === actorId || !interactionCharacter(e)) return false;
        const other = elementAt(e, time, scene.duration, true);
        const distance = (other.x - actor.x) * side * (actor.flip ? -1 : 1);
        return distance > 0 && distance < 172 * actor.scale && Math.abs(other.y - actor.y) < 65;
      });
      const waveLeft = move === "wave" && rig?.costume === "workshop" && !seated && near(1) && !near(-1);
      const samples = presetAnimation(actor, scene.duration, action, time, length, rig).keyframes;
      for (const key of samples.filter(k => k.time >= time)) {
        const result = seated && move !== "stand" ? { ...seated, id: key.id, time: key.time,
          emotion: actor.emotion, joints: { ...seated.joints, ...key.joints } } : key;
        if (rig) {
          result.gesture = "none";
          result.mouth = "auto";
          if (waveLeft && key.joints) {
            for (const limb of ["Arm", "Forearm", "Hand"]) {
              const left = rig.parts.find(p => p.role === "left" + limb);
              const right = rig.parts.find(p => p.role === "right" + limb);
              if (!left || !right) continue;
              const a = key.joints[left.id], b = key.joints[right.id];
              delete key.joints[left.id];
              delete key.joints[right.id];
              if (a) key.joints[right.id] = { ...a, angle: -a.angle, x: -a.x };
              if (b) key.joints[left.id] = { ...b, angle: -b.angle, x: -b.x };
            }
          }
          if (result.joints && !["stand", "sit"].includes(move)) {
            for (const [id, joint] of Object.entries(key.joints ?? {})) {
              const base = seated?.joints?.[id]?.angle ?? 0;
              result.joints[id] = { ...joint, angle: clamp(base + joint.angle *
                (move === "listen" ? .24 : energy), -175, 175) };
            }
          }
        }
        keys.set(key.time, result);
      }
      if (move === "sit") seated = keys.get(end);
      if (move === "stand") seated = undefined;
      if (move === "dance" || move === "celebrate") actor = { ...actor, emotion: "excited" };
    }
    keys.set(end, still(end));
    time = end;
  }
  if (keys.size > MAX_TRACK_KEYS) throw new Error("This is too many poses for one track. Split the actions between scenes.");
  const interactions = [...(scene.interactions ?? []), ...actions];
  const issue = interactionIssue(interactions, scene.duration, scene.elements);
  if (issue) throw new Error(issue);
  const first = keys.get(0)!;
  const animated: SceneElement = { ...source, motion: "still", x: first.x, y: first.y, animation: {
    ...(rig ? { footing: "keyed" as const } : {}), blink: source.animation?.blink ?? true, idle: "none",
    keyframes: [...keys.values()].sort((a, b) => a.time - b.time),
  } };
  if (camera && (scene.cameraAnimation || scene.cameraShots?.length))
    throw new Error("Your camera already has directions. Turn off the suggested camera to keep them.");
  return { ...scene, elements: scene.elements.map(e => e.id === actorId ? animated : e),
    ...(actions.length ? { interactions } : {}),
    ...(camera ? { cameraShots: [{ id: uid(), style: "follow" as const, start: 0, end: scene.duration,
      frame: { x: 400, y: 225, zoom: Math.min(1.3, Math.max(1, 1.65 / actor.scale)) },
      move: Math.min(1, scene.duration), targets: [actorId], offset: { x: 0, y: -100 }, follow: true,
      placement: "center" as const, note: "Follow this performance" }] } : {}),
  };
}
