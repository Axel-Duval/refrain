import { defineConfig, devices } from "@playwright/test"
import { APP_URL } from "./e2e/addresses.ts"

export default defineConfig({
  testDir: "e2e",
  timeout: 20_000,
  fullyParallel: true,
  forbidOnly: process.env["CI"] !== undefined,
  reporter: "list",
  use: { baseURL: APP_URL, actionTimeout: 5_000, trace: "retain-on-failure", locale: "fr-FR" },
  projects: [{ name: "phone", use: { ...devices["Pixel 7"], viewport: { width: 360, height: 740 } } }],
  webServer: { command: "node e2e/server.ts", url: `${APP_URL}/api/health`, reuseExistingServer: false }
})
