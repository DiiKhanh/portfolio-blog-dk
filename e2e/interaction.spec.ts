import { expect, test, type Page } from "@playwright/test";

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
