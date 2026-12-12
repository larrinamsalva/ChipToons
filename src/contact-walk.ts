import { solveTwoBone } from "./cinematic-gait";
import { neutralJoint, puppetTransforms } from "./puppet-model";
import type { JointSnapshot, PuppetRig } from "./puppet-model";
import { uid } from "./model";
import type { SceneElement } from "./model";
import type { ElementKeyframe } from "./animation-model";
import { elementBase, roundTime } from "./timeline";

const degrees = (x: number, y: number) => Math.atan2(y, x) * 180 / Math.PI;
const smooth = (x: number) => x * x * (3 - 2 * x);

/**
 * Sample alternating support and swing feet in world space. Solve the hips
 * and knees in the actor's unmirrored local frame. A smaller stride fits
 * short legs. The last half-step brings both feet under the resting pelvis.
 */
export function contactWalk(actor: SceneElement, rig: PuppetRig, endX: number,
  start: number, duration: number, energy: number, pace: "walk" | "jog" | "run" | "tiptoe" = "walk"): ElementKeyframe[] {
  const tiptoe = pace === "tiptoe";
  const rest = puppetTransforms(rig);
  const chains = (["left", "right"] as const).map(side => {
    const leg = rig.parts.find(p => p.role === side + "Leg");
    const shin = rig.parts.find(p => p.role === side + "Shin" && p.parentId === leg?.id);
    const foot = rig.parts.find(p => p.role === side + "Foot" && p.parentId === shin?.id);
    if (!leg || !shin || !foot || shin.y <= 0 || foot.y <= 0 ||
        Math.abs(shin.x) > 0.1 || Math.abs(foot.x) > 0.1 || actor.rotation || actor.flipY)
      throw new Error("For planted steps, use an upright puppet with a straight hip, shin and foot chain on each side.");
    const hip = rest[rig.parts.indexOf(leg)];
    const ankle = rest[rig.parts.indexOf(foot)];
    return { side, leg, shin, foot, length: ankle.y - hip.y };
  });
  const shortest = Math.min(...chains.map(chain => chain.length));
  if (shortest < 18) throw new Error("Make both leg chains longer before walking.");
  const travel = (endX - actor.x) * (actor.flip ? -1 : 1) / actor.scale;
  const sign = travel < 0 ? -1 : 1;
  const stride = shortest * (tiptoe ? .28 : .44);
  const count = Math.max(2, Math.ceil(Math.abs(travel) / stride) + 1);
  if (count > 29 || duration < count * .13)
    throw new Error("Give this walk more time or choose a closer destination.");
  const steps = Math.min(6, Math.floor(112 / count));
  const keys: ElementKeyframe[] = [];
  const base = elementBase(actor);
  // Each moving foot lands one half stride ahead. The other one keeps
  // the previous landing position, including the first and last holds.
  const landing = (i: number) => travel * Math.min(1, Math.max(0, i / (count - 1)));
  for (let i = 0; i <= count * steps; i++) {
    const k = Math.min(Math.floor(i / steps), count - 1);
    const u = i / steps - k;
    const phase = i / (count * steps);
    const swing = Math.sin(Math.PI * u) ** 2;
    const root = (landing(k) + landing(k - 1)) / 2 +
      (landing(k + 1) - landing(k - 1)) / 2 * (k === 0 || k === count - 1 ? smooth(u) : u);
    const positions = chains.map((chain, side) => {
      const moving = k % 2 === side;
      const x = (moving ? landing(k - 1) + (landing(k + 1) - landing(k - 1)) * smooth(u)
        : landing(k)) - root;
      const lift = moving ? swing * Math.min(chain.length * .29, (tiptoe ? 4 : 8) * energy) : 0;
      return { ...chain, x, lift };
    });
    // Lower the pelvis only as far as the stance demands. No stretching or
    // translating detached boots to hide an unreachable target.
    const drop = Math.max(0, ...positions.map(({ length, x, lift }) =>
      length - Math.sqrt(length ** 2 - x ** 2) - lift)) +
      Math.sin(phase * Math.PI) * (.75 + .55 * (1 - swing));
    // Both feet leave the floor briefly in a run. Keep the airborne arc
    // on the torso joint so floor shadows still use the authored path.
    const flight = (pace === "run" ? 5 : pace === "jog" ? 2 : 0) *
      Math.max(0, Math.cos(Math.PI * 2 * u)) ** 2 * Math.sin(phase * Math.PI);
    const joints: JointSnapshot = {};
    const set = (id: string, angle: number) => {
      if (Math.abs(angle) > .0001) joints[id] = { ...neutralJoint, angle };
    };
    if (i && i < count * steps) {
      for (const { leg, shin, foot, x, lift, length } of positions) {
        const solution = solveTwoBone({ x: 0, y: 0 }, { x, y: length - drop - lift },
          shin.y, foot.y, sign === 1 ? -1 : 1);
        if (!solution) throw new Error("The knees cannot reach this step. Check the leg lengths.");
        const hip = solution.upperAngle - degrees(shin.x, shin.y);
        const knee = solution.lowerAngle - 90 - hip;
        if (Math.abs(hip) > 90 || Math.abs(knee) > 125)
          throw new Error("These proportions bend a joint too far. Reduce the energy or adjust the knees.");
        set(leg.id, hip);
        set(shin.id, knee);
        set(foot.id, -hip - knee);
      }
      const weight = Math.cos(Math.PI * i / steps) * Math.min(1, 4 * phase, 4 * (1 - phase));
      for (const part of rig.parts) {
        const side = part.role.startsWith("left") ? -1 : 1;
        if (part.role === "torso" && flight) joints[part.id] = { ...neutralJoint, y: -flight };
        if (/Arm$/.test(part.role)) set(part.id, 18 * weight * sign * side * energy);
        if (/Forearm$/.test(part.role)) set(part.id, -10 * sign * energy * Math.sin(phase * Math.PI));
        if (part.role === "head") set(part.id, -1.9 * weight);
        if (part.role === "hair" || part.role === "accessory")
          set(part.id, 2.2 * Math.sin(Math.PI * i / steps) * energy);
      }
    }
    keys.push({ ...base, id: uid(), easing: "linear", time: roundTime(start + duration * phase),
      x: actor.x + root * actor.scale * (actor.flip ? -1 : 1),
      y: actor.y + drop * actor.scale, pose: phase < 1 ? "walking" : "standing", joints });
  }
  return keys;
}
