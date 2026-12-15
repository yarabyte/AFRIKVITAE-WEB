import path from "node:path";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    globals: false,
    exclude: ["**/node_modules/**", "**/tests/e2e/**", "**/.next/**"],
    projects: [
      {
        extends: true,
        test: {
          name: "server",
          environment: "node",
          // Inscription Better Auth + OTP + agrégats Prisma dépassent souvent 5 s.
          testTimeout: 30_000,
          include: [
            "src/server/**/*.{test,spec}.{ts,tsx}",
            "src/lib/**/*.{test,spec}.{ts,tsx}",
            "src/schemas/**/*.{test,spec}.{ts,tsx}",
            "tests/integration/**/*.{test,spec}.{ts,tsx}",
          ],
          exclude: ["**/node_modules/**", "**/tests/e2e/**"],
          fileParallelism: false,
        },
      },
      {
        extends: true,
        test: {
          name: "components",
          environment: "jsdom",
          include: [
            "src/components/**/*.{test,spec}.{ts,tsx}",
            "src/app/**/*.{test,spec}.{ts,tsx}",
          ],
          exclude: ["**/node_modules/**", "**/tests/e2e/**"],
        },
      },
    ],
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
});
