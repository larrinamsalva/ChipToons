import { test, expect } from "@playwright/test";
import { demo, saved } from "./production-helpers";

test("saved cartoon cards resume the creator's reviewed production steps", async ({ page }) => {
  await demo(page);
  await saved(page);
  await page.getByRole("button", { name: "My First Cartoon", exact: true }).click();
  const guide = page.getByRole("dialog", { name: "My First Cartoon" });
  await guide.getByRole("checkbox", { name: "Write your story" }).check();
  await guide.getByRole("button", { name: "Back to studio" }).click();
  await page.getByRole("button", { name: "Save and return to my cartoons" }).click();
  const progress = page.locator(".project-guide-progress").filter({ hasText: "1 of 8 steps reviewed" });
  await expect(progress).toBeVisible();
  await expect(progress.getByText("Next: Create your characters", { exact: true })).toBeVisible();
  await progress.getByRole("button", { name: /Open guided production for/ }).click();
  await expect(guide).toBeVisible();
  await expect(guide.getByRole("checkbox", { name: "Write your story" })).toBeChecked();
  await guide.getByRole("checkbox", { name: "Write your story" }).uncheck();
  await guide.getByRole("button", { name: "Back to studio" }).click();
  await page.getByRole("button", { name: "Save and return to my cartoons" }).click();
  await expect(page.locator(".project-guide-progress").filter({ hasText: "0 of 8 steps reviewed" })).toBeVisible();
});
