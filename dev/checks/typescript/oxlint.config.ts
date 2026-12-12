// What Oxlint holds the repository's TypeScript and JavaScript to, in dev/ and plugins/: no import
// cycle and no function harder to follow than one reading allows; in spot's page, Solid 2's rules
// and each layer importing only from the layers below it; and in spot's server, mod, and scripts,
// and in spot's tests, no type that the type checker takes on someone's word.
import solidV2 from "eslint-plugin-solid/configs/v2";
import { defineConfig, type DummyRuleMap } from "oxlint";

// Oxlint matches a path outside the folder of its settings by a pattern that begins with **.
const PAGE = "**/dev/spot/src";
// The page's layers of components, from the top.
const LAYERS = ["layouts", "routes", "features", "elements"];
// The parts of spot whose code holds no assertion, as dev/spot/architecture.md's Decisions say, and
// the tests, whose types a developer trusts as they trust the code's.
const ASSERTING_NOTHING = [
  ...["server", "hooks", "scripts"].map((part) => `**/plugins/spot/${part}/**`),
  "**/dev/spot/tests/**",
];
// TODO(rn@ccpm): the page under dev/spot/src joins ASSERTING_NOTHING, and its unit tests leave this
// list, once they hold no assertion.
const ASSERTING_YET = ["**/dev/spot/tests/unit/page/**"];

function refusing(folders: string[], message: string): DummyRuleMap {
  const group = folders.map((folder) => `**/${folder}/**`);
  return { "no-restricted-imports": ["error", { patterns: [{ group, message }] }] };
}

export default defineConfig({
  plugins: ["typescript", "import"],
  jsPlugins: ["eslint-plugin-solid", "eslint-plugin-sonarjs"],
  settings: solidV2.settings,
  rules: {
    "import/no-cycle": "error",
    // As complexipy's limit for the repository's Python, in dev/checks/python/pyproject.toml.
    "sonarjs/cognitive-complexity": ["error", 15],
  },
  overrides: [
    {
      files: ASSERTING_NOTHING,
      excludeFiles: ASSERTING_YET,
      rules: {
        "typescript/consistent-type-assertions": ["error", { assertionStyle: "never" }],
        "typescript/no-explicit-any": "error",
        "typescript/no-non-null-assertion": "error",
      },
    },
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
    ...LAYERS.slice(1).map((layer, above) => ({
      files: [`${PAGE}/${layer}/**`],
      rules: refusing(
        LAYERS.slice(0, above + 1),
        `src/${layer}/ imports from no layer above it: ${LAYERS.slice(0, above + 1).join(", ")}`,
      ),
    })),
    {
      files: [`${PAGE}/state/**`, `${PAGE}/api/**`],
      rules: refusing(LAYERS, "src/state/ and src/api/ hold no component and import none"),
    },
  ],
});
