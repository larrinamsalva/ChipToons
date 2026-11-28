import { test, expect } from "@playwright/test";
import { demo } from "./production-helpers";
test("guided production tracks review, resumes and opens the next studio", async ({ page }) => {
  await demo(page);
  const open = page.getByRole("button", { name: "My First Cartoon", exact: true });
  await open.click();
  const guide = page.getByRole("dialog", { name: "My First Cartoon" });
  await expect(guide.getByLabel("0 of 8 steps reviewed")).toHaveAttribute("value", "0");
  await guide.getByRole("checkbox", { name: "Write your story" }).check();
  await expect(guide.getByLabel("1 of 8 steps reviewed")).toHaveAttribute("value", "1");
  await guide.getByRole("button", { name: "Back to studio" }).click();
  await open.click();
  await expect(guide.getByRole("checkbox", { name: "Write your story" })).toBeChecked();
  await expect(guide.getByText("Create your characters", { exact: true }).first()).toBeVisible();
  await guide.getByRole("checkbox", { name: "Write your story" }).uncheck();
  await expect(guide.getByLabel("0 of 8 steps reviewed")).toHaveAttribute("value", "0");
  await guide.getByRole("button", { name: "Continue next step" }).click();
  await expect(page.getByRole("dialog", { name: "Write My Episode Script" })).toBeVisible();
});
