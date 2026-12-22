import { fileURLToPath } from "node:url"
import { defineConfig } from "vitest/config"

// Web modules import shared code through the same alias as the Vite build. The e2e folder belongs to Playwright.
export default defineConfig({
  resolve: { alias: { "@shared": fileURLToPath(new URL("./src/shared", import.meta.url)) } },
  test: { include: ["src/**/*.test.ts", "web/src/**/*.test.ts"], silent: "passed-only" }
})
