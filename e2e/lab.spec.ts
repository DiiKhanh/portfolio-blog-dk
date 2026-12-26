import { expect, test, type Page } from "@playwright/test";

const themes = [
  { theme: "dark", look: "night" },
  { theme: "light", look: "diorama" },
];

const unavailable = (page: Page) => page.getByRole("alert").filter({ hasText: "3D unavailable" });

/** Loads 3D in one theme with motion reduced, so every event and turn is drawn at its end state. */
async function open3d(page: Page, theme: string) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
  await page.goto("/lab", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Load 3D" }).click();
  const turn = page.getByRole("button", { name: "Turn right" });
  await expect(turn.or(unavailable(page))).toBeVisible({ timeout: 30_000 });
  return { turn, canvas: page.locator(".lab-view canvas"), failed: await unavailable(page).isVisible() };
}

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

for (const { theme, look } of themes) {
  test(`${theme} theme renders ${look}, supports keyboard orbit and survives context loss`, async ({ page }) => {
    const { turn, canvas, failed } = await open3d(page, theme);
    const plan = page.locator(".lab-view svg");
    if (failed) {
      await expect(plan).toBeVisible();
      return;
    }

    // A mounted canvas can still be empty. Compare the composited image before and after a turn.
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
    await expect(unavailable(page)).toBeVisible();
    await expect(plan).toBeVisible();
    await expect(plan.getByText("A2")).toHaveCount(0);
  });
}

test("the still diagram follows the theme", async ({ page }) => {
  await page.goto("/lab", { waitUntil: "networkidle" });
  const plan = page.locator(".lab-view svg");
  const colours = () => plan.evaluate((svg) => {
    const { color, backgroundColor } = getComputedStyle(svg);
    return `${color} on ${backgroundColor}`;
  });
  const dark = await colours();
  await page.getByRole("button", { name: "Switch to light mode" }).click();
  await expect.poll(colours).not.toBe(dark);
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

test("changing theme swaps the look in place without leaking", async ({ page }) => {
  await page.addInitScript(countGpuObjects);
  const { turn, canvas, failed } = await open3d(page, "dark");
  if (failed) return;
  await turn.click();
  await page.getByRole("button", { name: "Next event" }).click();
  await expect(page.getByRole("status")).toContainText("3 free");

  const night = await canvas.screenshot();
  const toggle = async (to: "light" | "dark") => {
    await page.getByRole("button", { name: `Switch to ${to} mode` }).click();
    await expect(page.locator("html")).toHaveClass(new RegExp(to));
  };
  const alive = () => page.evaluate(() => ({ ...(window as unknown as { gpuObjects: object }).gpuObjects }));

  await toggle("light");
  expect((await canvas.screenshot()).equals(night), "the diorama replaces the night scene").toBe(false);
  await toggle("dark");
  // The same pixels mean the event, the cars and the camera angle all came through both changes.
  await expect.poll(async () => (await canvas.screenshot()).equals(night)).toBe(true);

  await toggle("light");
  await toggle("dark");
  const settled = await alive();
  for (let i = 0; i < 3; i++) {
    await toggle("light");
    await toggle("dark");
  }
  expect(await alive()).toEqual(settled);
  await expect(page.getByRole("status")).toContainText("3 free");
  await expect(unavailable(page)).toHaveCount(0);
});
