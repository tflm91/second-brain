import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Test projects (see docs/adr/0010-teststrategie.md):
// - unit:      pure logic in Node, files named *.test.ts
// - component: React components in jsdom, files named *.test.tsx
// - integration: real queries against the local Supabase (needs Docker)
export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    restoreMocks: true,
    unstubEnvs: true,
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          environment: "node",
          include: ["src/**/*.test.ts", "scripts/**/*.test.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "component",
          environment: "jsdom",
          include: ["src/**/*.test.tsx"],
          setupFiles: ["./vitest.setup.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "integration",
          environment: "node",
          include: ["tests/integration/**/*.test.ts"],
          globalSetup: ["./tests/integration/global-setup.ts"],
          // Real network and database round trips, slower on CI runners.
          testTimeout: 20_000,
          hookTimeout: 30_000,
        },
      },
    ],
  },
});
