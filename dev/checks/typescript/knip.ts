// What knip takes as code that something uses, in dev/ and plugins/: what each entry reaches. The
// workspaces lie as dev/checks/typescript/package.json names them, but Mermaid's check, whose
// package.json and lock dev/checks/mermaid/ keeps apart.
import type { KnipConfig } from "knip";

export default {
  workspaces: {
    ".": {
      entry: [
        // What Claude Code loads, by spot's hooks.json, and what the mod runs.
        "../../../plugins/spot/hooks/register.ts",
        "../../../plugins/spot/server/index.ts",
        // What spot's server sends into the frame of an HTML file, which the browser runs there.
        "../../../plugins/spot/server/picker.ts",
        "../../../plugins/spot/scripts/*.ts",
      ],
      project: ["../../../plugins/**/*.ts", "!../../../plugins/*/dist/**"],
      // check.sh runs jscpd and oxfmt, which no file imports. claude-code, the types of the mod, is
      // no package: Claude Code gives it as it loads the mod.
      ignoreDependencies: ["jscpd", "oxfmt", "claude-code"],
    },
    // Mermaid's check, which check.sh runs.
    "../mermaid": {
      entry: ["*.mjs"],
      project: ["*.mjs"],
    },
    // The page: the files of src/ that the routes and Solid's start mode reach; spot's unit
    // tests, with what bun test loads before them, by spot's bunfig.toml, and the report of their
    // coverage, which check.sh runs; and spot's E2E test, by its Playwright settings, with its
    // report, which check.sh runs, and the recording of the replies that it replays, which a
    // developer runs.
    "../../spot": {
      entry: [
        "src/routes/**/*.tsx",
        "tests/unit/**/*.test.ts",
        "tests/coverage/{test,process,report}.ts",
        "tests/unit/page/jsx.ts",
        "tests/e2e/{record,report}.ts",
      ],
      playwright: { config: ["tests/e2e/playwright.config.ts"] },
      project: ["src/**/*.{ts,tsx,css}", "tests/**/*.ts"],
    },
  },
} satisfies KnipConfig;
