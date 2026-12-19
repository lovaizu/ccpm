// What knip takes as code that something uses, in dev/ and plugins/. The workspaces lie as
// dev/checks/typescript/package.json names them, but Mermaid's check, whose package.json and lock
// dev/checks/mermaid/ keeps apart.
import type { KnipConfig } from "knip";

export default {
  workspaces: {
    ".": {
      entry: [
        // What Claude Code loads, by spot's hooks.json, and what the mod runs.
        "../../../plugins/spot/hooks/register.ts",
        // What Claude Code loads of pair, by its hooks.json, and the contract that its plugin.json
        // names, and what its test kit runs.
        "../../../plugins/pair/hooks/*.ts",
        "../../../plugins/pair/types/pair.d.ts",
        "../../pair/tests/mod/*.ts",
        "../../pair/tests/hooks/*.ts",
        "../../../plugins/spot/server/index.ts",
        // What spot's server sends into the frame of an HTML file, which the browser runs there.
        "../../../plugins/spot/server/picker.ts",
        "../../../plugins/spot/scripts/*.ts",
      ],
      project: [
        "../../../plugins/**/*.ts",
        "../../pair/tests/**/*.ts",
        "!../../../plugins/*/dist/**",
        "!../../../plugins/*/packages/**",
      ],
      // check.sh runs jscpd and oxfmt, which no file imports. claude-code, the types of the mod, is
      // no package: Claude Code gives it as it loads the mod.
      ignoreDependencies: ["jscpd", "oxfmt", "claude-code"],
    },
    "../mermaid": {
      entry: ["*.mjs"],
      project: ["*.mjs"],
    },
    // The page: the files of src/ that the routes and Solid's start mode reach; spot's unit
    // tests, with what bun test loads before them, by spot's bunfig.toml, what a case loads before a
    // script it runs, and the report of their coverage, which tests.sh runs; and spot's E2E test,
    // by its Playwright settings, with its report, which tests.sh runs, and the recording of the
    // replies that it replays, which a developer runs; and the build of what spot's server, mod,
    // and scripts carry of valibot, with the names it bundles, which a developer runs.
    "../../spot": {
      entry: [
        "src/routes/**/*.tsx",
        "tests/unit/**/*.test.ts",
        "tests/coverage/{test,process,report}.ts",
        "tests/unit/scripts/clock.ts",
        "tests/e2e/{record,report}.ts",
        "packages/*.ts",
      ],
      playwright: { config: ["tests/e2e/playwright.config.ts"] },
      project: ["src/**/*.{ts,tsx,css}", "tests/**/*.ts", "packages/*.ts"],
    },
  },
} satisfies KnipConfig;
