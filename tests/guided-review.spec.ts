import { test, expect } from "@playwright/test";
import { restore } from "./production-helpers";
import { starterProject } from "../src/planner";

test("guided review finds missing recorded narration and opens the correct scene", async ({ page }) => {
  const project = starterProject();
  project.scenes[1].narration = "A voice to record";
  await restore(page, project);
  await page.getByRole("button", { name: "My First Cartoon", exact: true }).click();
  const guide = page.getByRole("dialog", { name: "My First Cartoon" });
  await guide.locator(".guided-scene-review summary").click();
  await expect(guide.getByText("Scene 2 has words without a recorded voice", { exact: false })).toBeVisible();
  await guide.getByRole("button", { name: "Review scene 2: voices", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Voices & Sound Studio" })).toBeVisible();
  await expect(page.locator(".scene-card[aria-current='step']")).toContainText(project.scenes[1].title);
});
