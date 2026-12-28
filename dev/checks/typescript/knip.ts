import type { KnipConfig } from "knip";

const LOADED_BY_CLAUDE_CODE_AS_HOOKS_JSON_SAYS = "../../../plugins/spot/hooks/register.ts";
const RUN_BY_THE_MOD = "../../../plugins/spot/server/main.ts";
const SENT_BY_THE_SERVER_INTO_THE_FRAME_OF_AN_HTML_FILE = "../../../plugins/spot/server/picker.ts";
const RUN_BY_CHECK_SH_AND_IMPORTED_BY_NO_FILE = ["jscpd", "oxfmt"];
const TYPES_THAT_CLAUDE_CODE_GIVES_AS_IT_LOADS_THE_MOD = "claude-code";

export default {
  workspaces: {
    ".": {
      entry: [
        LOADED_BY_CLAUDE_CODE_AS_HOOKS_JSON_SAYS,
        RUN_BY_THE_MOD,
        SENT_BY_THE_SERVER_INTO_THE_FRAME_OF_AN_HTML_FILE,
      ],
      project: [
        "../../../plugins/**/*.ts",
        "!../../../plugins/*/dist/**",
        "!../../../plugins/*/packages/**",
      ],
      ignoreDependencies: [
        ...RUN_BY_CHECK_SH_AND_IMPORTED_BY_NO_FILE,
        TYPES_THAT_CLAUDE_CODE_GIVES_AS_IT_LOADS_THE_MOD,
      ],
    },
    "../mermaid": {
      entry: ["*.mjs"],
      project: ["*.mjs"],
    },
    "../../spot": {
      entry: [
        "src/routes/**/*.tsx",
        "tests/unit/**/*.test.ts",
        "tests/coverage/{test,process,report}.ts",
        "tests/e2e/{record,report}.ts",
        "packages/*.ts",
      ],
      playwright: { config: ["tests/e2e/playwright.config.ts"] },
      project: ["src/**/*.{ts,tsx,css}", "tests/**/*.ts", "packages/*.ts"],
    },
  },
} satisfies KnipConfig;
