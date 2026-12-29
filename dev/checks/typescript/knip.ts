import type { KnipConfig } from "knip";

const MOD = "../../../plugins/spot/hooks/register.ts";
const SERVER = "../../../plugins/spot/server/main.ts";
const PICKER = "../../../plugins/spot/server/picker.ts";
const COMMAND_LINE_TOOLS = ["jscpd", "oxfmt"];
const CLAUDE_CODE_TYPES = "claude-code";
const IMPORTED_WHERE_KNIP_FOLLOWS_NO_IMPORT = [
  "../../../plugins/spot/hooks/commands.ts",
  "../../../plugins/spot/hooks/permissions.ts",
  "../../../plugins/spot/hooks/session.ts",
  "../../../plugins/spot/hooks/state.ts",
  "../../../plugins/spot/hooks/telling.ts",
  "../../../plugins/spot/hooks/works.ts",
  "../../../plugins/spot/server/domain/limits.ts",
  "../../../plugins/spot/server/handlers/served.ts",
  "../../../plugins/spot/server/handlers/timeLimit.ts",
];

export default {
  workspaces: {
    ".": {
      entry: [MOD, SERVER, PICKER, ...IMPORTED_WHERE_KNIP_FOLLOWS_NO_IMPORT],
      project: [
        "../../../plugins/**/*.ts",
        "!../../../plugins/*/dist/**",
        "!../../../plugins/*/packages/**",
      ],
      ignoreDependencies: [...COMMAND_LINE_TOOLS, CLAUDE_CODE_TYPES],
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
