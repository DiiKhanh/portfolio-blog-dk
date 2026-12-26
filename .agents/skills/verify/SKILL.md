---
name: verify
description: Check a change to this portfolio and blog - run the checks, start the built site, look at it on screen and stop it. Use before reporting a change as done or opening a pull request.
---

# Verify a change

Run everything from the repository root, one command at a time.

## 1. Checks

```sh
npm ci
npx playwright install --only-shell chromium   # once per machine and Playwright version
npm run lint
npm run typecheck
npm run build
npm run test:e2e
```

GitHub runs the same checks on every pull request (`.github/workflows/ci.yml`).

`test:e2e` serves the last build, so build again after an edit. It takes every page from the built sitemap, at 390 px and 1280 px: errors, internal links, sideways overflow, keyboard focus, diagram size on the phone and the masthead section marker. A new post or project needs no change to it. The desktop diagram test is skipped by design. It uses port 3217; set `E2E_PORT` when that is taken.

A failure is a fault in the site or in the change: fix that, not the check. `e2e/site.spec.ts` names the one known fault it lets through.

## 2. Look at it

Skip this when nothing visible can have changed.

Start the built site on a free port and keep the process number:

```sh
log=$(mktemp)
node_modules/.bin/next start --hostname 127.0.0.1 --port 0 > "$log" 2>&1 &
echo "pid $!  log $log"; sleep 2; cat "$log"
```

The `Local:` line is the URL. No `Ready` line means it did not start: the log says why.

Use a browser session of your own, so no other work is touched. Each shell call needs the variable again:

```sh
export CHROME_DEVTOOLS_AXI_SESSION=verify-portfolio
chrome-devtools-axi open <URL>/<page you changed>
chrome-devtools-axi emulate --viewport "390x844x1,mobile,touch"
chrome-devtools-axi screenshot "$(mktemp -d)/phone.png" --full-page
chrome-devtools-axi emulate --viewport "1280x800x1"
```

Open each screenshot and read it. A screenshot nobody looked at verifies nothing. Compare with `DESIGN.md`, and go through:

- **Phone and desktop width.** Also 768 px when the layout or a figure changed: the tests do not look there.
- **Light and dark.** The site starts dark whatever the system says; switch with the theme button in the header. Check contrast and both variants of themed figures.
- **Keyboard.** `chrome-devtools-axi press Tab`, forwards and backwards (`Shift+Tab`): the focused element is visible, its outline is whole and the order makes sense.
- **Reduced motion.** `chrome-devtools-axi stop`, then `export CHROME_DEVTOOLS_AXI_CHROME_ARGS=--force-prefers-reduced-motion`, open the page again and use what you changed: nothing should slide, scale or fade.

## 3. Stop

```sh
CHROME_DEVTOOLS_AXI_SESSION=verify-portfolio chrome-devtools-axi stop
kill <pid>
```

Stop only that process number, never by name or pattern: other servers may run on this machine. Confirm that `kill -0 <pid>` fails, then delete your log and screenshots.

## 4. Second AI review

It costs tokens, so it is not the default.

- Changes to how content is loaded or routed (`src/lib/blog.ts`, the `[slug]` pages), to client-side behaviour, to build configuration or dependencies, or to these checks: one `/code-review low` pass.
- Posts, project text, styling and everything else: none. The checks and your own look are enough.

One pass only. Fix what is real, rerun section 1, and do not review again.
