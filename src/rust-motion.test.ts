import { describe, expect, it } from "vitest";
import { easeAt } from "./timeline";
import { smoothstep } from "./rust-motion";
describe("Rust experiment smooth motion in the existing timeline", () => {
  it("preserves exact endpoints, midpoint and quarter samples", () => {
    expect([0, .25, .5, .75, 1].map(smoothstep)).toEqual([0, .15625, .5, .84375, 1]);
    expect(easeAt(.25, "smoothstep")).toBe(.15625);
    expect(easeAt(.25, "ease-in-out")).toBe(.125);
    expect(smoothstep(NaN)).toBe(0);
  });
});
