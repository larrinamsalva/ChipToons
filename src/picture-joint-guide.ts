import type { PuppetPart, PuppetRig } from "./puppet-model";
import { puppetTransforms } from "./puppet-model";

// A traced shin is often slightly to the side of its thigh. If all three
// drawings overlap a vertical hip line, move the pivots to that line and
// counter-shift the pictures. All neutral artwork must remain stationary.
export function alignPictureLegs(rig: PuppetRig): PuppetRig {
  if (rig.poses.length) throw new Error("Align a fresh tracing before making poses.");
  const world = puppetTransforms(rig);
  const anchor = new Map<string, number>();
  for (const side of ["left", "right"]) {
    const leg = rig.parts.find(p => p.role === side + "Leg");
    const shin = rig.parts.find(p => p.role === side + "Shin" && p.parentId === leg?.id);
    const foot = rig.parts.find(p => p.role === side + "Foot" && p.parentId === shin?.id);
    if (!leg || !shin || !foot || !leg.assetId || !shin.assetId || !foot.assetId)
      throw new Error("Keep a separate upper leg, shin and foot on each side first.");
    if (shin.y < 9 || foot.y < 9 || Math.max(foot.y, shin.y) > 2.5 * Math.min(foot.y, shin.y))
      throw new Error("Check the knee and ankle heights. Trace straight legs, with the feet below the knees.");
    const x = world[rig.parts.indexOf(leg)].x;
    for (const part of [shin, foot]) {
      const delta = x - world[rig.parts.indexOf(part)].x;
      if (Math.abs(part.pivotX + delta) > part.width * .42)
        throw new Error("These legs are too angled for straight hinges. Adjust the joints in Puppet Maker.");
      anchor.set(part.id, delta);
    }
  }
  const parts = rig.parts.map((part): PuppetPart => {
    const delta = anchor.get(part.id) ?? 0;
    const parentDelta = part.parentId ? anchor.get(part.parentId) ?? 0 : 0;
    const x = part.x + delta - parentDelta;
    if (Math.abs(x) > 320) throw new Error("Trace the parts closer together.");
    return { ...part, x, pivotX: part.pivotX + delta };
  });
  return { ...rig, parts };
}
