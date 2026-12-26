// What Oxlint holds the repository's TypeScript and JavaScript to, in dev/ and plugins/: no import
// cycle and no function harder to follow than one reading allows; in spot's page, Solid 2's rules,
// and each file kind's folder importing no other kind and no view, which reach the kinds only
// through their registry; in spot's page, server, and mod, each layer importing only what the
// dependency rule of dev/spot/architecture-strategy.md lets it, no part importing another, and the
// contract importing no part; in spot's server, mod, contract, scripts, and page, and in spot's
// tests, no type that the type checker takes on someone's word; and, where the type checker reads
// them, no use of a value typed `any`, such as what JSON.parse gives.
import { readdirSync } from "node:fs";
import solidV2 from "eslint-plugin-solid/configs/v2";
import { defineConfig, type DummyRuleMap } from "oxlint";

// Oxlint matches a path outside the folder of its settings by a pattern that begins with **.
const PAGE = "**/dev/spot/src";
const PLUGIN = "**/plugins/spot";
// The folders of src/features/kinds/, one for each file kind, which a contributor adds or changes
// with no other kind's code, and the views, which show any kind. The kinds are read from the folder,
// so that a new kind's pull request holds only its module and its registration.
const KINDS = readdirSync(new URL("../../spot/src/features/kinds/", import.meta.url), {
  withFileTypes: true,
})
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);
const VIEWS = ["file", "diff"];
// The parts of spot whose code holds no assertion, as dev/spot/architecture-strategy.md's Core
// strategy says, and the tests, whose types a developer trusts as they trust the code's.
const ASSERTING_NOTHING = [
  ...["contract", "server", "hooks", "scripts"].map((part) => `${PLUGIN}/${part}/**`),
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

type Refusal = { group: string[]; message: string; allowTypeImports?: boolean };

function refusal(folders: string[], message: string): Refusal {
  return { group: folders.map((folder) => `**/${folder}/**`), message };
}

/** Of modules that lie in no folder of their own, such as a server's main.ts. */
function moduleRefusal(modules: string[], message: string): Refusal {
  return { group: modules.map((module) => `**/${module}`), message };
}

function valuesOnly(refused: Refusal): Refusal {
  return { ...refused, allowTypeImports: true };
}

// A file that two overrides match takes the rule of the later one alone, so an override of a folder
// inside a layer refuses the layer's imports again.
function refusing(...refusals: Refusal[]): DummyRuleMap {
  return { "no-restricted-imports": ["error", { patterns: refusals }] };
}

// Each part refuses the folders of the others. The contract is all that they share.
const NOT_IN_PAGE = refusal(
  ["spot/server", "spot/hooks", "spot/scripts"],
  "spot's page imports of spot's plugin its contract/ alone",
);
const NOT_IN_SERVER = refusal(
  ["hooks", "src"],
  "spot's server imports neither the mod nor the page",
);
// `scripts` stays with the mod, which runs them as processes.
const NOT_IN_MOD = refusal(
  ["server", "scripts", "src"],
  "spot's mod imports neither the server nor the page",
);
const NOT_IN_CONTRACT = refusal(
  ["server", "hooks", "scripts", "src"],
  "spot's contract/ imports no part of spot",
);

/** What a folder of src/ may not import, whole or but for its types. */
function pageLayer(folder: string, refused: string[], typesOnly: string[] = []): Refusal[] {
  const may = `src/${folder}/ may not import this, by the dependency rule`;
  return [
    NOT_IN_PAGE,
    ...(refused.length > 0 ? [refusal(refused, may)] : []),
    ...(typesOnly.length > 0 ? [valuesOnly(refusal(typesOnly, `${may}, but for its types`))] : []),
  ];
}

// TODO(rn@ccpm): once src/state/ is gone, its entries here and in the refusals go with it.
const PAGE_LAYERS: Readonly<Record<string, Refusal[]>> = {
  // `translation`, `api`, and `app` are refused but for types, `layouts` refused to all below it.
  layouts: pageLayer("layouts", [], ["app", "api"]),
  routes: pageLayer("routes", ["layouts"], ["app", "api"]),
  app: pageLayer("app", [
    "layouts",
    "routes",
    "features",
    "elements",
    "page",
    "translation",
    "state",
  ]),
  page: pageLayer(
    "page",
    ["layouts", "routes", "translation", "state"],
    ["app", "api", "features"],
  ),
  translation: pageLayer(
    "translation",
    ["layouts", "routes", "page", "api", "state"],
    ["app", "features"],
  ),
  features: pageLayer("features", ["layouts", "routes", "app", "page", "translation", "api"]),
  elements: pageLayer("elements", [
    "layouts",
    "routes",
    "features",
    "app",
    "page",
    "translation",
    "api",
  ]),
  api: pageLayer("api", [
    "layouts",
    "routes",
    "features",
    "elements",
    "app",
    "page",
    "translation",
    "state",
  ]),
  state: pageLayer("state", ["layouts", "routes"], ["features"]),
};

function pageRefusals(folder: string): Refusal[] {
  return PAGE_LAYERS[folder] ?? [];
}

const SERVER_LAYERS = {
  handlers: [
    NOT_IN_SERVER,
    refusal(["infra"], "server/handlers/ imports server/domain/ alone of the server"),
    moduleRefusal(["main", "environment"], "server/handlers/ imports nothing above it"),
  ],
  domain: [
    NOT_IN_SERVER,
    valuesOnly(refusal(["infra"], "server/domain/ takes of server/infra/ its types alone")),
    refusal(["handlers"], "server/domain/ imports nothing above it"),
    moduleRefusal(["main", "environment"], "server/domain/ imports nothing above it"),
  ],
  infra: [
    NOT_IN_SERVER,
    refusal(["handlers", "domain"], "server/infra/ imports nothing above it"),
    moduleRefusal(["main", "environment"], "server/infra/ imports nothing above it"),
  ],
};

const MOD_LAYERS = {
  domain: [
    NOT_IN_MOD,
    valuesOnly(refusal(["infra"], "hooks/domain/ takes of hooks/infra/ its types alone")),
    moduleRefusal(["register", "lifecycle"], "hooks/domain/ imports nothing above it"),
  ],
  infra: [
    NOT_IN_MOD,
    refusal(["domain"], "hooks/infra/ imports nothing above it"),
    moduleRefusal(["register", "lifecycle"], "hooks/infra/ imports nothing above it"),
  ],
};

function layersIn(part: string, layers: Record<string, Refusal[]>) {
  return Object.entries(layers).map(([layer, refusals]) => ({
    files: [`${PLUGIN}/${part}/${layer}/**`],
    rules: refusing(...refusals),
  }));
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
    ...Object.entries(PAGE_LAYERS).map(([folder, refusals]) => ({
      files: [`${PAGE}/${folder}/**`],
      rules: refusing(...refusals),
    })),
    ...KINDS.map((kind) => ({
      files: [`${PAGE}/features/kinds/${kind}/**`],
      rules: refusing(
        ...pageRefusals("features"),
        refusal(
          [...KINDS.filter((other) => other !== kind), ...VIEWS],
          `src/features/kinds/${kind}/ imports no other kind and no view: ${VIEWS.join(", ")}`,
        ),
      ),
    })),
    ...VIEWS.map((view) => ({
      files: [`${PAGE}/features/${view}/**`],
      rules: refusing(
        ...pageRefusals("features"),
        refusal(
          KINDS.map((kind) => `kinds/${kind}`),
          "src/features/file/ and diff/ reach a kind only through src/features/kinds/registry.ts",
        ),
        refusal(
          VIEWS.filter((other) => other !== view),
          "src/features/file/ and diff/ import neither the other",
        ),
      ),
    })),
    { files: [`${PLUGIN}/contract/**`], rules: refusing(NOT_IN_CONTRACT) },
    { files: [`${PLUGIN}/server/**`], rules: refusing(NOT_IN_SERVER) },
    ...layersIn("server", SERVER_LAYERS),
    // In no layer, as the frame of an HTML file runs them with the contract alone.
    {
      files: [`${PLUGIN}/server/picker.ts`, `${PLUGIN}/server/frameText.ts`],
      rules: refusing(
        NOT_IN_SERVER,
        refusal(["handlers", "domain", "infra"], "server/picker.ts uses contract/ alone"),
        moduleRefusal(["main", "environment"], "server/picker.ts uses contract/ alone"),
      ),
    },
    { files: [`${PLUGIN}/hooks/**`], rules: refusing(NOT_IN_MOD) },
    ...layersIn("hooks", MOD_LAYERS),
  ],
});
