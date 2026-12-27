// Chromium alone, the engine of Chrome and Edge, whose answers the unit tests' records of the
// browser hold too. Six cases at once, however few the cores, as a case mostly waits while the double
// of the mod replays recorded work, but no more, as each takes a browser, and too many starting at
// once slow the unit tests that CI runs beside them past their timeouts. No retry, as a run that
// passed only on a second try hides a fault. A Then waits as long as the double takes to replay a
// worker's longest recorded work, at its recorded time.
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
