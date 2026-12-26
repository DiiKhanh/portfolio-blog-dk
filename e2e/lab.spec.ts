import { expect, test } from "@playwright/test";

test("both diagrams work without a 3D download", async ({ page }) => {
  await page.goto("/lab", { waitUntil: "networkidle" });
  const lot = page.getByRole("img", { name: /Parking lot/ });
  await expect(lot).toHaveAccessibleName(/A2, A4, B1, B3/);
  const event = page.getByRole("button", { name: "Next event" });
  await event.click();
  await expect(lot).toHaveAccessibleName(/A4, B1, B3/);
  await page.route("**/*.js", route => route.abort());
  await page.getByRole("button", { name: "Load 3D" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "3D unavailable" })).toBeVisible();
  await event.click();
  await expect(lot).toHaveAccessibleName(/A4, B1, B3, B4/);
  await page.getByRole("button", { name: "Next request step" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText(/returns 202/)).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("img", { name: /Worklane/ })).toHaveAccessibleName(/1 sent/);
});

for (const look of ["night", "diorama"]) {
  test(`${look} renders a first frame, supports keyboard orbit and survives context loss`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`/lab?look=${look}`);
    const plan = page.locator(".lab-view svg");
    const turn = page.getByRole("button", { name: "Turn right" });
    const unavailable = page.getByRole("alert").filter({ hasText: "3D unavailable" });
    await expect(turn.or(unavailable)).toBeVisible({ timeout: 15000 });
    if (await unavailable.isVisible()) {
      await expect(plan).toBeVisible();
      return;
    }

    // A mounted canvas can still be empty. Compare the composited image before and after a turn.
    const canvas = page.locator(".lab-view canvas");
    const first = await canvas.screenshot();
    expect(first.byteLength).toBeGreaterThan(10_000);
    await turn.focus();
    await page.keyboard.press("Enter");
    await expect.poll(async () => (await canvas.screenshot()).equals(first)).toBe(false);
    await page.getByRole("button", { name: "Next event" }).click();
    await expect(page.getByRole("status")).toContainText("3 free");
    await canvas.evaluate((element: HTMLCanvasElement) => {
      element.getContext("webgl2")!.getExtension("WEBGL_lose_context")!.loseContext();
    });
    await expect(unavailable).toBeVisible();
    await expect(plan).toBeVisible();
    await expect(plan.getByText("A2")).toHaveCount(0);
  });
}
