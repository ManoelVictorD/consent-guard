import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    testTimeout: 30000,
    hookTimeout: 30000,
    coverage: {
      provider: "v8",
      reporter: ["text", "json-summary"],
      include: ["src/catalog.ts", "src/guide.ts", "src/inventory.ts", "src/report.ts", "src/scoring.ts"],
      exclude: [],
      // Medido 16/12/2026 (onda 5): 97.63/98.27/96.66/97.43 (statements/branches/functions/lines).
      thresholds: { statements: 97, branches: 98, functions: 96, lines: 97 },
    },
  },
});
