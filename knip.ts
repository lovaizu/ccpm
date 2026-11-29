// What knip takes as code that something uses, in dev/ and plugins/: what each entry reaches.
import type { KnipConfig } from "knip";

export default {
  workspaces: {
    ".": {
      entry: [
        // What Claude Code loads, by spot's hooks.json, and what the mod runs.
        "plugins/spot/hooks/register.ts",
        "plugins/spot/server/index.ts",
        "plugins/spot/scripts/*.ts",
      ],
      project: ["plugins/**/*.ts", "!plugins/*/dist/**"],
      // dev/scripts/check.sh runs jscpd and oxfmt, which no file imports. claude-code, the types of
      // the mod, is no package: Claude Code gives it as it loads the mod.
      ignoreDependencies: ["jscpd", "oxfmt", "claude-code"],
    },
    // The checks' own JavaScript, with the tools of their package.json.
    "dev/scripts": {
      entry: ["*.mjs"],
    },
    // The page: the files of src/ that the routes and Solid's start mode reach.
    "dev/spot": {
      entry: ["src/routes/**/*.tsx"],
      project: ["src/**/*.{ts,tsx,css}"],
    },
  },
} satisfies KnipConfig;
