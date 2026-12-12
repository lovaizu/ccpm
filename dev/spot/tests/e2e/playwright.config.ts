// Chromium alone, the engine of Chrome and Edge, whose answers the unit tests' records of the
// browser hold too; one run at a time, as each run starts its own server; no retry, as a run that
// passed only on a second try hides a fault. A Then waits as long as the double of the mod takes to
// replay a worker's longest recorded work, at its recorded time.
import { defineConfig, devices } from "@playwright/test";
import { tmpdir } from "node:os";
import { join } from "node:path";

const records = process.env.SPOT_E2E_RECORDS || join(tmpdir(), "spot-e2e");

export default defineConfig({
  testDir: ".",
  outputDir: records,
  workers: 1,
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
