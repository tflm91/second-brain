import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// Test projects (see docs/adr/0010-teststrategie.md):
// - unit:      pure logic in Node, files named *.test.ts
// - component: React components in jsdom, files named *.test.tsx
// An "integration" project against local Supabase follows in WP2.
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
          include: ["src/**/*.test.ts"],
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
    ],
  },
});
