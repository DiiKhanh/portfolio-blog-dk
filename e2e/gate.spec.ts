import { expect, test } from "@playwright/test";

test("the operator confirms both plates and a queued entry is recorded once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/lab");
  await page.getByRole("link", { name: "Gate check-in" }).click();
  const main = page.getByRole("main");
  const button = (name: string) => main.getByRole("button", { name, exact: true });
  const status = main.getByRole("status");
  await expect(main.locator("canvas")).toHaveCount(0);
  await button("Load 3D").click();
  await expect(button("Play motion")).toBeVisible({ timeout: 30_000 });
  const canvas = main.locator(".gate-scene > canvas");
  const guide = main.locator(".gate-guide canvas");
  const plateFrame = () => guide.evaluate((image: HTMLCanvasElement) => image.toDataURL());
  await expect.poll(() => guide.evaluate((image: HTMLCanvasElement) =>
    image.getContext("2d")!.getImageData(0, 0, 1, 1).data[3])).toBe(255);
  const still = await canvas.screenshot();
  const plateStill = await plateFrame();
  await page.waitForTimeout(350);
  expect((await canvas.screenshot()).equals(still)).toBe(true);
  await button("Turn left").press("Enter");
  await expect.poll(async () => (await canvas.screenshot()).equals(still)).toBe(false);
  await button("Reset view").click();
  await expect.poll(async () => (await canvas.screenshot()).equals(still)).toBe(true);
  const bounds = await canvas.boundingBox();
  if (!bounds) throw new Error("Missing gate canvas");
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 4);
  await page.mouse.down();
  await page.mouse.move(bounds.x + bounds.width / 4, bounds.y + bounds.height / 4);
  await page.mouse.up();
  await expect.poll(async () => (await canvas.screenshot()).equals(still)).toBe(false);
  await button("Reset view").press("Enter");
  await expect.poll(async () => (await plateFrame()) === plateStill).toBe(true);
  await button("Play motion").press("Enter");
  // On software WebGL a screenshot can block until the animation ends.
  // Probe the live bumper crop during motion, then compare the full scene at rest.
  await expect.poll(async () => (await plateFrame()) === plateStill).toBe(false);
  await expect(status).toContainText("TEST248", { timeout: 30_000 });
  await expect.poll(async () => (await canvas.screenshot()).equals(still)).toBe(false);
  await expect(main.getByRole("listitem")).toHaveCount(0);
  await button("Confirm entry").press("Enter");
  await expect(main.getByRole("listitem")).toHaveText([/TEST248/]);
  await button("Disconnect").click();
  await button("Next car").click();
  await expect(status).toContainText("TEST249", { timeout: 30_000 });
  await button("Confirm entry").click();
  await expect(status).toContainText("Waiting");
  const history = main.getByRole("listitem");
  await expect(history).toHaveCount(1);
  if (page.viewportSize()!.width < 500) {
    for (const width of [320, 390, 430]) {
      await page.setViewportSize({ width, height: 844 });
      await expect(main.locator(".gate-receipt p")).toBeVisible();
      const fits = await main.locator(".gate-phone").evaluate(phone => {
        const outer = phone.parentElement!.getBoundingClientRect();
        const inner = phone.getBoundingClientRect();
        return inner.top >= outer.top && inner.bottom <= outer.bottom &&
          inner.left >= outer.left && inner.right <= outer.right && phone.scrollHeight <= phone.clientHeight;
      });
      expect(fits, `phone fits at ${width}px`).toBe(true);
    }
  }
  await button("Reconnect").click();
  await expect(history).toHaveText([/TEST248/, /TEST249/]);
  await button("Disconnect").click();
  await button("Reconnect").click();
  await expect(history).toHaveText([/TEST248/, /TEST249/]);
  await button("Start again").click();
  await expect(history).toHaveCount(0);
});

test("3D starts on request and keeps the still if the context is lost", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/lab/gate");
  await page.getByRole("button", { name: "Load 3D" }).click();
  await expect(page.getByRole("button", { name: "Confirm entry" })).toBeEnabled({ timeout: 30_000 });
  await page.locator(".gate-scene > canvas").evaluate((canvas: HTMLCanvasElement) => {
    canvas.getContext("webgl2")!.getExtension("WEBGL_lose_context")!.loseContext();
  });
  await expect(page.getByRole("main").getByRole("alert")).toContainText("3D unavailable");
  await expect(page.locator(".gate-poster")).toBeVisible();
});
