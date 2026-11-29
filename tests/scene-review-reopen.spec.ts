import { test, expect } from "@playwright/test";
import { demo } from "./production-helpers";
test("editing a reviewed scene reopens its review", async ({ page }) => {
  await demo(page);
  const tabs = page.locator(".mobile-editor-tabs");
  const scenes = tabs.getByRole("button", { name: "Scenes", exact: true });
  const edit = tabs.getByRole("button", { name: "Edit scene", exact: true });
  if (await scenes.isVisible()) await scenes.click();
  const progress = page.getByRole("region", { name: "Scene review progress" });
  await progress.getByRole("checkbox", { name: "Mark scene 1 reviewed" }).check();
  await expect(progress.getByLabel("Reviewed storyboard scenes")).toHaveAttribute("value", "1");
  if (await edit.isVisible()) await edit.click();
  await page.getByLabel("Scene title", { exact: true }).fill("A revised opening");
  if (await scenes.isVisible()) await scenes.click();
  await expect(progress.getByRole("checkbox", { name: "Mark scene 1 reviewed" })).not.toBeChecked();
  await expect(progress.getByLabel("Reviewed storyboard scenes")).toHaveAttribute("value", "0");
  await progress.getByRole("checkbox", { name: "Mark scene 1 reviewed" }).check();
  await expect(progress.getByLabel("Reviewed storyboard scenes")).toHaveAttribute("value", "1");
});
