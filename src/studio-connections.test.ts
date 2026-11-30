import { describe, expect, it } from "vitest";
import { CREATIVE_STUDIOS, connectionLabel } from "./studio-connections";

describe("external creative studio catalog", () => {
  it("uses HTTPS studio launch pages and identifies the local-only tool", () => {
    expect(new Set(CREATIVE_STUDIOS.map((item) => item.id)).size).toBe(CREATIVE_STUDIOS.length);
    expect(CREATIVE_STUDIOS.filter((studio) => !studio.launchUrl).map((studio) => studio.id))
      .toEqual(["cineswarm"]);
    for (const studio of CREATIVE_STUDIOS) {
      expect(studio.description.length).toBeGreaterThan(5);
      expect(studio.instructions.length).toBeGreaterThan(15);
      if (studio.launchUrl) {
        const url = new URL(studio.launchUrl);
        expect(url.protocol).toBe("https:");
        expect(url.hostname).toBe("michaelwave369.github.io");
      }
    }
    expect(CREATIVE_STUDIOS.find((studio) => studio.id === "paracut")?.launchUrl)
      .toBe("https://michaelwave369.github.io/paracut/studio.html");
  });

  it("only offers image start for known, manual image sources", () => {
    const imageStudios = CREATIVE_STUDIOS.filter((studio) => studio.canStartFromImage);
    expect(imageStudios.map((studio) => studio.id)).toEqual(["framefield", "auralith"]);
    expect(imageStudios.every((studio) => studio.state === "manual-image")).toBe(true);
    expect(CREATIVE_STUDIOS.filter((studio) => studio.state === "planned")
      .every((studio) => !studio.canStartFromImage)).toBe(true);
  });

  it("does not describe planned connections as active integrations", () => {
    expect(connectionLabel("planned")).toBe("Standalone studio");
    expect(connectionLabel("manual-video")).toContain("Manual");
    expect(connectionLabel("manual-image")).toContain("Manual");
  });
});
