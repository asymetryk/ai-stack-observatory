import { expect, test } from "@playwright/test";

test("overview and analyze north-star loop", async ({ page }) => {
  await page.goto("/overview");
  await expect(page.getByText("Active Technologies")).toBeVisible();
  await page.goto("/analyze?url=https://github.com/example/viking");
  await expect(page.getByText("WATCH", { exact: true })).toBeVisible();
  await expect(page.getByText("74%", { exact: true })).toBeVisible();
});
