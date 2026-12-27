import { defineConfig, devices } from "@playwright/test";

import { getLocalSupabase } from "./scripts/local-supabase";

const port = Number(process.env.PORT ?? 3100);
const baseURL = `http://localhost:${port}`;
const isCI = Boolean(process.env.CI);

// Always test against the local Supabase, whatever .env.local contains. The
// workers load this file again but inherit the variable set here.
if (!process.env.E2E_SUPABASE_READY) {
  const { url, publishableKey } = getLocalSupabase();
  process.env.NEXT_PUBLIC_SUPABASE_URL = url;
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = publishableKey;
  process.env.E2E_SUPABASE_READY = "1";
}

// E2E tests run against the production build (`next build` + `next start`),
// not the dev server, so they exercise what is deployed.
export default defineConfig({
  testDir: "./tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  // More parallel browsers are slower: starting them dominates the run time.
  workers: 2,
  reporter: isCI
    ? [["github"], ["html", { open: "never" }]]
    : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `npm run build && npm run start -- --port ${port}`,
    url: baseURL,
    reuseExistingServer: !isCI,
    timeout: 240_000,
    stdout: "pipe",
  },
});
