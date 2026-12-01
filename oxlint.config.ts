// What Oxlint holds the repository's TypeScript and JavaScript to, in dev/ and plugins/: no import
// cycle and no function harder to follow than one reading allows; and, in spot's page, Solid 2's
// rules and each layer importing only from the layers below it.
import solidV2 from "eslint-plugin-solid/configs/v2";
import { defineConfig, type DummyRuleMap } from "oxlint";

// The folder of spot's page, whose rules are set by its path.
const PAGE = "dev/spot/src";
// The page's layers of components, from the top.
const LAYERS = ["layouts", "routes", "features", "elements"];

// A rule that refuses an import of the folders, saying what the folder of the importer may import.
function refusing(folders: string[], message: string): DummyRuleMap {
  const group = folders.map((folder) => `**/${folder}/**`);
  return { "no-restricted-imports": ["error", { patterns: [{ group, message }] }] };
}

export default defineConfig({
  plugins: ["typescript", "import"],
  jsPlugins: ["eslint-plugin-solid", "eslint-plugin-sonarjs"],
  // What a tool writes: the page as built, and the routes' types that the build generates.
  ignorePatterns: ["plugins/*/dist/**", "dev/spot/file-routes.d.ts"],
  settings: solidV2.settings,
  rules: {
    "import/no-cycle": "error",
    // As complexipy's limit for the repository's Python, in pyproject.toml.
    "sonarjs/cognitive-complexity": ["error", 15],
  },
  overrides: [
    {
      files: [`${PAGE}/**`],
      rules: {
        ...solidV2.rules,
        // @solid-primitives/i18n's translator calls the function it's given on each word it gives,
        // in the scope that asks for the word, as a create* or use* function does, but its name
        // doesn't say so to the rule.
        "solid/reactivity": ["warn", { customReactiveFunctions: ["translator"] }],
      },
    },
    // Each layer below the top imports nothing from the layers above it.
    ...LAYERS.slice(1).map((layer, above) => ({
      files: [`${PAGE}/${layer}/**`],
      rules: refusing(
        LAYERS.slice(0, above + 1),
        `src/${layer}/ imports from no layer above it: ${LAYERS.slice(0, above + 1).join(", ")}`,
      ),
    })),
    // The page's state and its API hold what the components draw on, and no component.
    {
      files: [`${PAGE}/state/**`, `${PAGE}/api/**`],
      rules: refusing(LAYERS, "src/state/ and src/api/ hold no component and import none"),
    },
  ],
});
