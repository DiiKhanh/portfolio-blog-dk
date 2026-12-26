import { defineConfig } from "@playwright/test";

const port = Number(process.env.E2E_PORT ?? 3217);
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./e2e",
  // One server and one browser at a time keeps the run predictable on small machines.
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  // One test walks every page, so the limit covers the whole site.
  timeout: 180_000,
  reporter: "list",
  use: { baseURL },
  projects: [
    { name: "phone", use: { viewport: { width: 390, height: 844 } } },
    { name: "desktop", use: { viewport: { width: 1280, height: 800 } } },
  ],
  // Serves the output of `npm run build`. A server already on the port is an error, never reused.
  webServer: {
    command: `node_modules/.bin/next start --hostname 127.0.0.1 --port ${port}`,
    url: baseURL,
    reuseExistingServer: false,
  },
});
