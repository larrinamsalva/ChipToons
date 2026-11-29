import { test, expect } from "@playwright/test";
import { restore } from "./production-helpers";
import { starterProject } from "../src/planner";
import { makeScene } from "../src/model";

test("scene finder jumps beyond the first storyboard page and handles an empty search", async ({ page }) => {
  const p = starterProject();
  p.scenes = Array.from({ length: 15 }, (_, i) => makeScene(p.characters, i));
  p.scenes[13].title = "Find the missing wagon";
  p.scenes[13].chapter = "resolution";
  await restore(page, p);
  const mobileScenes = page.locator(".mobile-editor-tabs").getByRole("button", { name: "Scenes", exact: true });
  if (await mobileScenes.isVisible()) await mobileScenes.click();
  const finder = page.locator(".storyboard-finder");
  await finder.locator("summary").click();
  const search = finder.getByRole("searchbox", { name: "Search storyboard scenes" });
  await search.fill("not found");
  await expect(finder.getByText("0 of 15 scenes found")).toBeVisible();
  await search.fill("14");
  await expect(finder.getByText("1 of 15 scenes found")).toBeVisible();
  await finder.getByRole("button", { name: /14\. Find the missing wagon/ }).click();
  await expect(page.locator(".scene-card[aria-current='step']")).toContainText("Find the missing wagon");
  await finder.getByRole("button", { name: "Clear scene search" }).click();
  await expect(finder.getByText("15 of 15 scenes found")).toBeVisible();
  await finder.getByLabel("Filter by story chapter").selectOption("resolution");
  await expect(finder.getByRole("button", { name: /14\. Find the missing wagon/ })).toBeVisible();
});
