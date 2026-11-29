import { test, expect } from "@playwright/test";
import { demo, saved, backup } from "./production-helpers";
test("mark scenes reviewed, filter and preserve progress in backups", async ({ page }) => {
  await demo(page);
  const mobile = page.locator(".mobile-editor-tabs").getByRole("button", { name: "Scenes", exact: true });
  if (await mobile.isVisible()) await mobile.click();
  const progress = page.getByRole("region", { name: "Scene review progress" });
  await progress.getByRole("checkbox", { name: "Mark scene 1 reviewed" }).check();
  await expect(progress.getByLabel("Reviewed storyboard scenes")).toHaveAttribute("value", "1");
  const finder = page.locator(".storyboard-finder");
  await finder.locator("summary").click();
  await finder.getByLabel("Filter by scene review").selectOption("reviewed");
  await expect(finder.getByRole("list", { name: "Scene search results" }).getByRole("button")).toHaveCount(1);
  await finder.locator("summary").click();
  await saved(page);
  expect((await backup(page)).data.scenes[0].creatorReviewed).toBe(true);
  await progress.getByRole("checkbox", { name: "Mark scene 1 reviewed" }).uncheck();
  await expect(progress.getByLabel("Reviewed storyboard scenes")).toHaveAttribute("value", "0");
});
