import { expect, test, type Locator, type Page } from "@playwright/test";

/** Holds back matching requests until the returned function is called, to see what a slow network shows. */
async function hold(page: Page, matches: (url: URL) => boolean) {
  let release = () => {};
  const released = new Promise<void>((resolve) => { release = resolve; });
  await page.route(matches, async (route) => {
    await released;
    await route.continue();
  });
  return release;
}

const underlined = (links: Locator) =>
  links.evaluateAll((all) => all.filter((link) => getComputedStyle(link).textDecorationLine.includes("underline")).map((link) => link.textContent));

test("a project card and a post row open from anywhere on them", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  // Forced, because the link deliberately lies over the picture and the date.
  await page.locator(".project-card .project-art").first().click({ force: true });
  await expect(page).toHaveURL(/\/projects\//);

  await page.goto("/blog", { waitUntil: "networkidle" });
  await page.locator(".post-row time").first().click({ force: true });
  await expect(page).toHaveURL(/\/blog\/./);
});

test("the other links on a project card keep their own target", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const code = page.locator(".project-card").getByRole("link", { name: "Code" }).first();
  const onTop = await code.evaluate((link) => {
    link.scrollIntoView({ block: "center" });
    const { left, top, width, height } = link.getBoundingClientRect();
    return link.contains(document.elementFromPoint(left + width / 2, top + height / 2));
  });
  expect(onTop).toBe(true);
});

test("a tag is marked before its posts arrive", async ({ page, viewport }) => {
  await page.goto("/blog", { waitUntil: "networkidle" });
  const release = await hold(page, (url) => url.searchParams.get("tag") === "Go");
  const count = page.locator(".post-list > .eyebrow");
  const all = await count.textContent();
  if (viewport!.width < 700) {
    const select = page.getByRole("combobox");
    await select.selectOption("Go");
    await expect(select).toHaveValue("Go");
  } else {
    const go = page.getByRole("button", { name: "Go", exact: true });
    await go.click();
    await expect(go).toHaveAttribute("aria-pressed", "true");
  }
  await expect(count).toHaveText(all!);
  release();
  await expect(count).toContainText("tagged Go");
});

test("a menu link is marked while its page is on the way", async ({ page }) => {
  const release = await hold(page, (url) => url.pathname === "/blog");
  await page.goto("/services");
  const navigation = page.getByRole("navigation", { name: "Main navigation" });
  const writing = navigation.getByRole("link", { name: "Writing" });
  await writing.click();
  await expect(writing).toHaveCSS("text-decoration-line", "underline");
  await expect(navigation.getByRole("link", { name: "Services" })).toHaveCSS("text-decoration-line", "none");
  await expect(page).toHaveURL(/\/services$/);
  release();
  await expect(page).toHaveURL(/\/blog$/);
});

test("only the pressed link is marked while its page is on the way", async ({ page }) => {
  const menu = page.getByRole("navigation", { name: "Main navigation" }).getByRole("link");
  const scenes = page.getByRole("navigation", { name: "Lab scenes" }).getByRole("link");
  let release = await hold(page, (url) => url.pathname === "/lab");
  await page.goto("/#projects");
  await expect.poll(() => underlined(menu)).toEqual(["Work"]);
  await menu.filter({ hasText: "Lab" }).press("Enter");
  await expect.poll(() => underlined(menu)).toEqual(["Lab"]);
  release();
  await expect(page).toHaveURL(/\/lab$/);
  await expect.poll(() => underlined(scenes)).toEqual(["Bay sensors"]);

  release = await hold(page, (url) => url.pathname === "/lab/blind-spots");
  await scenes.filter({ hasText: "Blind spots" }).press("Enter");
  await expect.poll(() => underlined(scenes)).toEqual(["Blind spots"]);
  release();
  await expect(page).toHaveURL(/\/lab\/blind-spots$/);
  await expect.poll(() => underlined(scenes)).toEqual(["Blind spots"]);
});

test("with reduced motion an outdated list still dims", async ({ page, viewport }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/blog", { waitUntil: "networkidle" });
  const release = await hold(page, (url) => url.searchParams.get("tag") === "Go");
  const list = page.locator(".post-list");
  await expect(list).toHaveCSS("opacity", "1");
  if (viewport!.width < 700) await page.getByRole("combobox").selectOption("Go");
  else await page.getByRole("button", { name: "Go", exact: true }).click();
  await expect(list).toHaveCSS("opacity", "0.45");
  release();
  await expect(list).toHaveCSS("opacity", "1");
});

test("loading 3D leaves the main buttons where they are", async ({ page, viewport }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const place = async (button: Locator) => {
    const { x, y } = (await button.boundingBox())!;
    return [Math.round(x), Math.round(y + await page.evaluate(() => scrollY))];
  };

  await page.goto("/lab", { waitUntil: "networkidle" });
  const next = page.getByRole("button", { name: "Next event" });
  const nextBefore = await place(next);
  await page.getByRole("button", { name: "Load 3D" }).press("Enter");
  await expect(page.getByRole("button", { name: "Reset view" })).toBeVisible({ timeout: 30_000 });
  expect(await place(next), "Next event").toEqual(nextBefore);

  // Above 60rem the gate button is right-aligned beside the title.
  if (viewport!.width > 700) await page.setViewportSize({ width: 768, height: 900 });
  await page.goto("/lab/gate", { waitUntil: "networkidle" });
  const main = page.locator(".gate-actions .filled-action");
  const mainBefore = await place(main);
  await main.press("Enter");
  await expect(page.getByRole("button", { name: "Disconnect" })).toBeVisible({ timeout: 30_000 });
  expect(await place(main), "gate button").toEqual(mainBefore);
});

test("stepping through the lab keeps each button in place", async ({ page }) => {
  await page.goto("/lab", { waitUntil: "networkidle" });
  for (const [start, steps] of [["Next event", 3], ["Next request step", 4]] as const) {
    const button = page.getByRole("button", { name: start });
    // The label changes on the last step, so the button is followed by its element.
    const element = (await button.elementHandle())!;
    await element.scrollIntoViewIfNeeded();
    const edge = (box: { x: number; y: number; width: number } | null) =>
      page.viewportSize()!.width < 700 ? [box!.x, box!.y] : [box!.y];
    const before = edge(await element.boundingBox());
    for (let step = 1; step <= steps; step++) {
      await element.click();
      expect(edge(await element.boundingBox()), `${start}, step ${step}`).toEqual(before);
    }
  }
});

test("the outline follows the section being read in both directions", async ({ page, viewport }) => {
  test.skip(viewport!.width < 700, "The outline is a closed disclosure on phones.");
  await page.goto("/blog/go-concurrency", { waitUntil: "networkidle" });
  const headings = page.locator(".prose-blog h2[id]");
  const marked = page.locator(".rail-desktop [aria-current]");
  const read = async (index: number, offset: number) => {
    await headings.nth(index).evaluate((heading, gap) => {
      window.scrollTo({ top: heading.getBoundingClientRect().top + window.scrollY - gap, behavior: "instant" });
    }, offset);
  };
  const href = async (index: number) => `#${await headings.nth(index).getAttribute("id")}`;

  await read(1, 100);
  await expect(marked).toHaveAttribute("href", await href(1));
  // Scrolled back: the heading is still on screen, but the text above it belongs to the section before.
  await read(1, 300);
  await expect(marked).toHaveAttribute("href", await href(0));
});

test("the outline marks the last visible section at the end of the page", async ({ page, viewport }) => {
  test.skip(viewport!.width < 700, "The outline is a closed disclosure on phones.");
  const marked = page.locator(".rail-desktop [aria-current]");
  const last = page.locator(".rail-desktop a").last();
  // Two frames, so the outline has answered the scroll or resize before it is read.
  const settled = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

  // Too tall for the last heading to reach the reading line, then reached by resizing instead.
  for (const heights of [[1100], [900, 1100]]) {
    await page.setViewportSize({ width: 1440, height: heights[0] });
    await page.goto("/blog/typescript-generics", { waitUntil: "networkidle" });
    await last.click();
    for (const height of heights) {
      await page.setViewportSize({ width: 1440, height });
      await settled();
      expect(await marked.textContent(), `${heights.join(" to ")}px high, at ${height}px`).toBe(await last.textContent());
    }
  }
});

test("back to top cannot be reached before it is shown", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const button = page.getByLabel("Back to top");
  await expect(button).toBeHidden();
  await page.evaluate(() => window.scrollTo({ top: 600, behavior: "instant" }));
  await expect(button).toBeVisible();
  await button.click();
  await expect(button).toBeHidden();
  await expect(page.getByRole("main")).toBeFocused();
});
