import { expect, test, type Page } from "@playwright/test";

const unavailable = (page: Page) => page.getByRole("alert").filter({ hasText: "3D unavailable" });
const lot = (page: Page) => page.getByRole("img", { name: /Parking lot/ });

/** Loads 3D with motion reduced, so every change is drawn at its end state. */
async function open3d(page: Page, theme: string) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
  await page.goto("/lab/blind-spots", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Load 3D" }).click();
  const turn = page.getByRole("button", { name: "Turn right" });
  await expect(turn.or(unavailable(page))).toBeVisible({ timeout: 30_000 });
  return { turn, canvas: page.locator(".lab-view canvas"), failed: await unavailable(page).isVisible() };
}

test("the plan follows the camera by keyboard without a 3D download", async ({ page }) => {
  await page.goto("/lab/blind-spots", { waitUntil: "networkidle" });
  await expect(lot(page)).toHaveAccessibleName(/Not sure: A5, A6, A7, B4, B6, B7/);
  await page.getByRole("slider", { name: "Raise the camera" }).press("End");
  const slide = page.getByRole("slider", { name: "Slide the camera" });
  await slide.focus();
  for (let i = 0; i < 42; i++) await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("status")).toContainText("Every bay is in clear view");
  await expect(lot(page)).toHaveAccessibleName(/Free: A2, A3, A7, B2, B4, B7. Not sure: none/);

  await page.route("**/*.js", route => route.abort());
  await page.getByRole("button", { name: "Load 3D" }).click();
  await expect(unavailable(page)).toBeVisible();
  await slide.press("Home");
  await expect(page.getByRole("status")).toContainText("Not sure about");
});

test("both scenes link to each other", async ({ page }) => {
  await page.goto("/lab", { waitUntil: "networkidle" });
  const scenes = page.getByRole("navigation", { name: "Lab scenes" });
  await scenes.getByRole("link", { name: "Blind spots" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Blind spots");
  await expect(scenes.getByRole("link", { name: "Blind spots" })).toHaveAttribute("aria-current", "page");
  const lab = page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Lab" });
  await expect(lab).toHaveCSS("text-decoration-line", "underline");
  await scenes.getByRole("link", { name: "Bay sensors" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Neural Parking");
});

for (const theme of ["dark", "light"]) {
  test(`${theme} theme draws the points, turns, moves the camera and survives context loss`, async ({ page }) => {
    const { turn, canvas, failed } = await open3d(page, theme);
    const plan = page.locator(".lab-view svg");
    if (failed) {
      await expect(plan).toBeVisible();
      return;
    }
    const changes = async (act: () => Promise<void>, what: string) => {
      const before = await canvas.screenshot();
      await act();
      await expect.poll(async () => (await canvas.screenshot()).equals(before), { message: what }).toBe(false);
    };
    expect((await canvas.screenshot()).byteLength).toBeGreaterThan(20_000);
    await changes(() => page.getByRole("button", { name: "Show what the camera sees" }).click(), "measuring");
    await turn.focus();
    await changes(() => page.keyboard.press("Enter"), "turning");
    await changes(() => page.getByRole("slider", { name: "Raise the camera" }).press("End"), "raising");
    await changes(() => page.getByRole("button", { name: "Look through the lens" }).click(), "looking through the lens");
    await changes(() => page.getByRole("button", { name: "Step outside" }).click(), "stepping outside");
    await canvas.evaluate((element: HTMLCanvasElement) => {
      element.getContext("webgl2")!.getExtension("WEBGL_lose_context")!.loseContext();
    });
    await expect(unavailable(page)).toBeVisible();
    await expect(plan).toBeVisible();
  });
}

test("reduced motion keeps the car park still until Play motion is pressed", async ({ page, viewport }) => {
  test.skip(viewport!.width > 832, "The scene is the same at every width, and slow to draw without a graphics chip.");
  const { canvas, failed } = await open3d(page, "dark");
  if (failed) return;
  const still = await canvas.screenshot();
  await page.waitForTimeout(1500);
  expect((await canvas.screenshot()).equals(still), "nothing moves by itself").toBe(true);
  await page.getByRole("button", { name: "Play motion" }).click();
  await expect(page.getByRole("button", { name: "Stop motion" })).toBeVisible();
  const frames = new Set<string>();
  for (let i = 0; i < 6; i++) {
    await page.waitForTimeout(350);
    frames.add((await canvas.screenshot()).toString("base64"));
  }
  expect(frames.size, "different frames while playing").toBeGreaterThan(2);
  await expect(page.getByRole("button", { name: "Play motion" })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("status")).toContainText("Every bay is in clear view");
});

/** Counts the WebGL objects still alive, to show that a theme change frees the look it replaces. */
function countGpuObjects() {
  const live: Record<string, number> = {};
  Object.assign(window, { gpuObjects: live });
  const prototype = WebGL2RenderingContext.prototype as unknown as Record<string, (...args: unknown[]) => unknown>;
  for (const kind of ["Buffer", "Framebuffer", "Program", "Renderbuffer", "Texture", "VertexArray"]) {
    const create = prototype[`create${kind}`];
    const remove = prototype[`delete${kind}`];
    live[kind] = 0;
    prototype[`create${kind}`] = function (...args) {
      live[kind]++;
      return create.apply(this, args);
    };
    prototype[`delete${kind}`] = function (...args) {
      if (args[0]) live[kind]--;
      return remove.apply(this, args);
    };
  }
}

test("changing theme keeps the view and frees the look it replaces", async ({ page, viewport }) => {
  test.skip(viewport!.width > 832, "The scene is the same at every width, and slow to draw without a graphics chip.");
  await page.addInitScript(countGpuObjects);
  const { turn, canvas, failed } = await open3d(page, "dark");
  if (failed) return;
  await page.getByRole("button", { name: "Show what the camera sees" }).click();
  await turn.click();
  await page.getByRole("slider", { name: "Slide the camera" }).press("End");
  const toggle = async (to: "light" | "dark") => {
    await page.getByRole("button", { name: `Switch to ${to} mode` }).click();
    await expect(page.locator("html")).toHaveClass(new RegExp(to));
  };
  const alive = () => page.evaluate(() => ({ ...(window as unknown as { gpuObjects: object }).gpuObjects }));
  await toggle("light");
  await toggle("dark");
  const night = await canvas.screenshot();
  const settled = await alive();
  await toggle("light");
  expect((await canvas.screenshot()).equals(night), "the day look replaces the night").toBe(false);
  await toggle("dark");
  await expect.poll(async () => (await canvas.screenshot()).equals(night)).toBe(true);
  expect(await alive()).toEqual(settled);
  await expect(unavailable(page)).toHaveCount(0);
});
