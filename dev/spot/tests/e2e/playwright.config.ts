import { defineConfig, devices } from "@playwright/test";
import { tmpdir } from "node:os";
import { join } from "node:path";

const records = process.env.SPOT_E2E_RECORDS || join(tmpdir(), "spot-e2e");

export default defineConfig({
  testDir: ".",
  outputDir: records,
  fullyParallel: true,
  workers: 6,
  retries: 0,
  forbidOnly: true,
  timeout: 180_000,
  expect: { timeout: 30_000 },
  reporter: "list",
  use: {
    ...devices["Desktop Chrome"],
    locale: "en-US",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium" }],
});
