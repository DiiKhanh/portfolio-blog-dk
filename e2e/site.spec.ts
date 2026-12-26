import { expect, test, type APIRequestContext, type Page } from "@playwright/test";

/** Pages come from the sitemap, so new posts and projects are covered without editing this file. */
async function sitePaths(request: APIRequestContext) {
  const response = await request.get("/sitemap.xml");
  expect(response.ok(), "sitemap.xml").toBe(true);
  // The sitemap holds production URLs; only their paths apply to the local build.
  const paths = [...(await response.text()).matchAll(/<loc>(.*?)<\/loc>/g)].map(
    ([, url]) => new URL(url).pathname,
  );
  expect(paths.some((path) => path.startsWith("/blog/")), "sitemap lists posts").toBe(true);
  expect(paths.some((path) => path.startsWith("/projects/")), "sitemap lists projects").toBe(true);
  return paths;
}

test("every page opens cleanly, fits the width and links only to what exists", async ({ page, request }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(`${page.url()}: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`${page.url()}: ${message.text()} ${message.location().url}`);
  });

  /** Target URL to the first page that refers to it. */
  const links = new Map<string, string>();

  for (const path of await sitePaths(request)) {
    const response = await page.goto(path, { waitUntil: "networkidle" });
    expect.soft(response?.status(), `status of ${path}`).toBe(200);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect.soft(overflow, `sideways overflow in px on ${path}`).toBeLessThanOrEqual(0);

    const targets = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLAnchorElement | HTMLImageElement>("a[href], img[src]")]
        .map((element) => ("href" in element ? element.href : element.src))
        .filter((url) => url.startsWith(`${location.origin}/`)),
    );
    for (const target of targets) if (!links.has(target)) links.set(target, path);
  }

  const bodies = new Map<string, { status: number; html: string }>();
  for (const [target, source] of links) {
    const { origin, pathname, search, hash } = new URL(target);
    const url = `${origin}${pathname}${search}`;
    let body = bodies.get(url);
    if (!body) {
      const response = await request.get(url);
      body = { status: response.status(), html: await response.text() };
      bodies.set(url, body);
    }
    expect.soft(body.status, `${pathname}${search}, linked from ${source}`).toBe(200);
    if (hash) {
      const id = decodeURIComponent(hash.slice(1));
      expect.soft(body.html.includes(`id="${id}"`), `${pathname}${hash}, linked from ${source}`).toBe(true);
    }
  }

  expect.soft(errors, "browser errors").toEqual([]);
});

/** Describes what is wrong with the focused element's visibility, or returns null. */
function focusFault() {
  const element = document.activeElement;
  if (!element || element === document.body) return null;
  const label = `<${element.tagName.toLowerCase()}> "${(element.getAttribute("aria-label") ?? element.textContent ?? "").trim().slice(0, 40)}"`;

  const box = element.getClientRects()[0];
  if (!box) return `${label} has no box`;
  // The middle of the part inside the window: a focused code block can be taller than the screen.
  const x = (Math.max(box.left, 0) + Math.min(box.right, innerWidth)) / 2;
  const y = (Math.max(box.top, 0) + Math.min(box.bottom, innerHeight)) / 2;
  const hit = document.elementFromPoint(x, y);
  if (!hit || !(element.contains(hit) || hit.contains(element))) return `${label} is off screen or covered`;

  // The outline may be drawn by an ancestor, such as a figure frame that clips its link.
  let outlined: Element | null = element;
  while (outlined && getComputedStyle(outlined).outlineStyle === "none") outlined = outlined.parentElement;
  if (!outlined) return `${label} has no focus outline`;

  const style = getComputedStyle(outlined);
  const reach = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
  const inner = outlined.getBoundingClientRect();
  for (let parent = outlined.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
    const { overflowX, overflowY } = getComputedStyle(parent);
    const outer = parent.getBoundingClientRect();
    const cut: string[] = [];
    if (overflowX !== "visible") {
      if (inner.left - reach < outer.left - 1) cut.push("left");
      if (inner.right + reach > outer.right + 1) cut.push("right");
    }
    if (overflowY !== "visible") {
      if (inner.top - reach < outer.top - 1) cut.push("top");
      if (inner.bottom + reach > outer.bottom + 1) cut.push("bottom");
    }
    if (cut.length) return `${label} has its focus outline clipped (${cut.join(", ")}) by .${parent.className}`;
  }
  return null;
}

// Backwards from the end of the page, because that is where a sticky bar hides the focused element.
async function focusFaults(page: Page) {
  // Not the End key: its smooth scroll would still be running during the first steps.
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
  const count = await page.locator("a[href], button, select, summary, [tabindex='0']").count();
  const faults = new Set<string>();
  for (let step = 0; step < count; step++) {
    await page.keyboard.press("Shift+Tab");
    const fault = await page.evaluate(focusFault);
    if (fault) faults.add(fault);
  }
  return [...faults];
}

test("keyboard focus stays visible while tabbing back through each page", async ({ page, request }) => {
  for (const path of await sitePaths(request)) {
    await page.goto(path, { waitUntil: "networkidle" });
    expect.soft(await focusFaults(page), path).toEqual([]);
  }
});

test("drawn diagrams keep their authored size on a phone", async ({ page, request, viewport }) => {
  test.skip(viewport!.width > 832, "Diagrams shrink to fit only above 52rem, by design.");
  let found = 0;
  for (const path of await sitePaths(request)) {
    await page.goto(path);
    for (const diagram of await page.locator('figure img[src*=".svg"]').filter({ visible: true }).all()) {
      found++;
      const sizes = await diagram.evaluate((image: HTMLImageElement) => ({
        shown: image.clientWidth,
        authored: Number(image.getAttribute("width")),
      }));
      expect.soft(sizes.shown, `diagram width on ${path}`).toBeGreaterThanOrEqual(sizes.authored);
    }
  }
  expect(found, "diagrams found").toBeGreaterThan(0);
});

test("the masthead marks the section last chosen from the home page", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const navigation = page.getByRole("navigation", { name: "Main navigation" });
  const work = navigation.getByRole("link", { name: "Work" });
  const contact = navigation.getByRole("link", { name: "Contact" });

  await page.getByRole("link", { name: "See my work" }).click();
  await expect(work).toHaveCSS("text-decoration-line", "underline");

  await contact.click();
  await expect(contact).toHaveCSS("text-decoration-line", "underline");
  await expect(work).toHaveCSS("text-decoration-line", "none");
});

test("the masthead fits narrow screens and enlarged text", async ({ page, viewport }) => {
  test.skip(viewport!.width > 832, "One run covers every width.");
  const browser = await page.context().newCDPSession(page);
  await browser.send("Page.enable");
  // The last run widens the text, so that a system font wider than this machine's still fits one row.
  for (const { standard, wide } of [{ standard: 16 }, { standard: 24 }, { standard: 32 }, { standard: 16, wide: true }]) {
    // The browser's own text size, which also moves the rem breakpoints.
    await browser.send("Page.setFontSizes", { fontSizes: { standard } });
    for (const width of [320, 360, 390, 768]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/lab", { waitUntil: "networkidle" });
      if (wide) await page.addStyleTag({ content: ".masthead a { font-family: Verdana, sans-serif; letter-spacing: 0.02em; }" });
      const layout = await page.evaluate(() => {
        const items = [...document.querySelectorAll(".masthead-inner a, .masthead-inner button")];
        const middle = (selector: string) => {
          const { top, bottom } = document.querySelector(selector)!.getBoundingClientRect();
          return (top + bottom) / 2;
        };
        return {
          toggleOffset: Math.abs(middle(".masthead .wordmark") - middle(".masthead .icon-control")),
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          outside: items.filter((item) => {
            const { left, right } = item.getBoundingClientRect();
            return left < 0 || right > document.documentElement.clientWidth;
          }).length,
          // A label broken over two lines has text boxes at two heights.
          broken: items.filter((item) => {
            const range = document.createRange();
            range.selectNodeContents(item);
            return item.tagName === "A" && new Set([...range.getClientRects()].map((box) => Math.round(box.top))).size > 1;
          }).map((item) => item.textContent),
          rows: new Set([...document.querySelectorAll(".masthead-links a")].map((link) =>
            Math.round(link.getBoundingClientRect().top))).size,
        };
      });
      const where = `at ${width}px with ${standard}px ${wide ? "wide " : ""}text`;
      expect.soft(layout.overflow, `sideways overflow ${where}`).toBeLessThanOrEqual(0);
      expect.soft(layout.outside, `masthead items off screen ${where}`).toBe(0);
      expect.soft(layout.broken, `masthead labels broken ${where}`).toEqual([]);
      // Doubled text on the narrowest phone leaves no room for both on one row in a wide font.
      if (!(width === 320 && standard === 32)) {
        expect.soft(layout.toggleOffset, `theme button away from the name ${where}`).toBeLessThan(2);
      }
      if (standard === 16) expect.soft(layout.rows, `rows of links ${where}`).toBe(1);
    }
  }
});
