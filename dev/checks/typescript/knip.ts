import type { KnipConfig } from "knip";

const LOADED_BY_CLAUDE_CODE = [
  "../../../plugins/spot/hooks/register.ts",
  "../../../plugins/spot/server/main.ts",
];
const FRAME_SCRIPTS = ["../../../plugins/spot/server/picker.ts"];
const RUN_BY_CHECK_SH = ["jscpd", "oxfmt"];
const PROVIDED_BY_CLAUDE_CODE = ["claude-code"];

const ROUTES = ["src/routes/**/*.tsx"];
const UNIT_TESTS = ["tests/unit/**/*.test.ts"];
const COVERAGE_SCRIPTS = ["tests/coverage/{test,process,report}.ts"];
const E2E_SCRIPTS = ["tests/e2e/{record,report}.ts"];
const PACKAGE_BUILD_SCRIPTS = ["packages/*.ts"];

const MERMAID_CHECK = "../mermaid";

export default {
  workspaces: {
    ".": {
      entry: [...LOADED_BY_CLAUDE_CODE, ...FRAME_SCRIPTS],
      project: [
        "../../../plugins/**/*.ts",
        "!../../../plugins/*/dist/**",
        "!../../../plugins/*/packages/**",
      ],
      ignoreDependencies: [...RUN_BY_CHECK_SH, ...PROVIDED_BY_CLAUDE_CODE],
    },
    [MERMAID_CHECK]: {
      entry: ["*.mjs"],
      project: ["*.mjs"],
    },
    "../../spot": {
      entry: [
        ...ROUTES,
        ...UNIT_TESTS,
        ...COVERAGE_SCRIPTS,
        ...E2E_SCRIPTS,
        ...PACKAGE_BUILD_SCRIPTS,
      ],
      playwright: { config: ["tests/e2e/playwright.config.ts"] },
      project: ["src/**/*.{ts,tsx,css}", "tests/**/*.ts", "packages/*.ts"],
    },
  },
} satisfies KnipConfig;
