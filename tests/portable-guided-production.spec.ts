import { test, expect } from "@playwright/test";
import { demo, saved, backup, restore } from "./production-helpers";

test("reviewed steps survive a downloaded backup restored as a separate cartoon", async ({ page }) => {
  await demo(page);
  await page.getByRole("button", { name: "My First Cartoon", exact: true }).click();
  const guide = page.getByRole("dialog", { name: "My First Cartoon" });
  await guide.getByRole("checkbox", { name: "Write your story" }).check();
  await guide.getByRole("button", { name: "Back to studio" }).click();
  await saved(page);
  const original = (await backup(page)).data;
  expect(original.guidedReviewedSteps).toEqual(["story"]);
  await restore(page, original);
  await page.getByRole("button", { name: "My First Cartoon", exact: true }).click();
  await expect(guide.getByRole("checkbox", { name: "Write your story" })).toBeChecked();
  await guide.getByRole("checkbox", { name: "Write your story" }).uncheck();
  await guide.getByRole("button", { name: "Back to studio" }).click();
  await saved(page);
  const restored = (await backup(page)).data;
  expect(restored.id).not.toBe(original.id);
  expect(restored.guidedReviewedSteps).toEqual([]);
});
