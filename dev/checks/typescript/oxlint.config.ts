// What Oxlint holds the repository's TypeScript and JavaScript to, in dev/ and plugins/: no import
// cycle and no function harder to follow than one reading allows; in spot's page, Solid 2's rules
// and each layer importing only from the layers below it; in spot's server, mod, scripts, and
// page, and in spot's tests, no type that the type checker takes on someone's word; and, where the
// type checker reads them, no use of a value typed `any`, such as what JSON.parse gives.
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
  `${PAGE}/**`,
  "**/dev/spot/tests/**",
];
// The mod and its unit tests rest on Claude Code's declarations, which no check of a push has, as
// dev/checks/typescript/tsconfig.json says, so a value that they take from Claude Code has no type
// that a rule could judge.
const UNTYPED = ["**/plugins/spot/hooks/**", "**/dev/spot/tests/unit/hooks/**"];

// The rules that Oxlint turns on by default once it reads types, which the repository hasn't
// chosen: of the rules that read types, it chooses only those that refuse using a value typed `any`.
const TYPED_DEFAULTS = [
  "await-thenable",
  "no-array-delete",
  "no-base-to-string",
  "no-duplicate-type-constituents",
  "no-floating-promises",
  "no-for-in-array",
  "no-implied-eval",
  "no-meaningless-void-operator",
  "no-misused-spread",
  "no-redundant-type-constituents",
  "no-unsafe-unary-minus",
  "no-useless-default-assignment",
  "require-array-sort-compare",
  "restrict-template-expressions",
  "unbound-method",
];

function refusing(folders: string[], message: string): DummyRuleMap {
  const group = folders.map((folder) => `**/${folder}/**`);
  return { "no-restricted-imports": ["error", { patterns: [{ group, message }] }] };
}

export default defineConfig({
  plugins: ["typescript", "import"],
  jsPlugins: ["eslint-plugin-solid", "eslint-plugin-sonarjs"],
  options: { typeAware: true },
  settings: solidV2.settings,
  rules: {
    ...Object.fromEntries(TYPED_DEFAULTS.map((rule) => [`typescript/${rule}`, "off"])),
    "import/no-cycle": "error",
    // As complexipy's limit for the repository's Python, in dev/checks/python/pyproject.toml.
    "sonarjs/cognitive-complexity": ["error", 15],
  },
  overrides: [
    {
      files: ASSERTING_NOTHING,
      rules: {
        "typescript/consistent-type-assertions": ["error", { assertionStyle: "never" }],
        "typescript/no-explicit-any": "error",
        "typescript/no-non-null-assertion": "error",
      },
    },
    {
      files: ASSERTING_NOTHING,
      excludeFiles: UNTYPED,
      rules: {
        "typescript/no-unsafe-argument": "error",
        "typescript/no-unsafe-assignment": "error",
        "typescript/no-unsafe-call": "error",
        "typescript/no-unsafe-member-access": "error",
        "typescript/no-unsafe-return": "error",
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
