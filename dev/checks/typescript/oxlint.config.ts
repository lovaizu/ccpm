import { readdirSync } from "node:fs";
import solidV2 from "eslint-plugin-solid/configs/v2";
import { defineConfig, type DummyRuleMap } from "oxlint";

const PAGE = "**/dev/spot/src";
const PLUGIN = "**/plugins/spot";

function foldersIn(parent: string): string[] {
  return readdirSync(new URL(parent, import.meta.url), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}

const KINDS = foldersIn("../../spot/src/features/kinds/");
const VIEWS = ["file", "diff"];
const NO_TYPE_ASSERTIONS = [
  ...["contract", "server", "hooks"].map((part) => `${PLUGIN}/${part}/**`),
  `${PAGE}/**`,
  "**/dev/spot/tests/**",
];
const UNTYPED = [`${PLUGIN}/hooks/**`, "**/dev/spot/tests/unit/hooks/**"];

const TYPED_DEFAULTS_NOT_CHOSEN = [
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

function moduleRefusal(modules: string[], message: string): Refusal {
  return { group: modules.map((module) => `**/${module}`), message };
}

function valuesOnly(refused: Refusal): Refusal {
  return { ...refused, allowTypeImports: true };
}

function replacingImportRule(...refusals: Refusal[]): DummyRuleMap {
  return { "no-restricted-imports": ["error", { patterns: refusals }] };
}

const NOT_IN_PAGE = refusal(
  ["spot/server", "spot/hooks"],
  "spot's page imports of spot's plugin its contract/ alone",
);
const NOT_IN_SERVER = refusal(
  ["hooks", "src"],
  "spot's server imports neither the mod nor the page",
);
const NOT_IN_MOD = refusal(["server", "src"], "spot's mod imports neither the server nor the page");
const NOT_IN_CONTRACT = refusal(
  ["server", "hooks", "src"],
  "spot's contract/ imports no part of spot",
);

function pageLayer(folder: string, refused: string[], allButTypes: string[] = []): Refusal[] {
  const may = `src/${folder}/ may not import this, by the dependency rule`;
  return [
    NOT_IN_PAGE,
    ...(refused.length > 0 ? [refusal(refused, may)] : []),
    ...(allButTypes.length > 0
      ? [valuesOnly(refusal(allButTypes, `${may}, but for its types`))]
      : []),
  ];
}

const PAGE_LAYERS: Readonly<Record<string, Refusal[]>> = {
  layouts: pageLayer("layouts", [], ["app", "api"]),
  routes: pageLayer("routes", ["layouts"], ["app", "api"]),
  app: pageLayer("app", ["layouts", "routes", "features", "elements", "page", "translation"]),
  page: pageLayer("page", ["layouts", "routes", "translation"], ["app", "api", "features"]),
  translation: pageLayer("translation", ["layouts", "routes", "page", "api"], ["app", "features"]),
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
  ]),
  i18n: pageLayer("i18n", [
    "layouts",
    "routes",
    "features",
    "elements",
    "app",
    "page",
    "translation",
    "api",
  ]),
};

const FEATURES_REFUSALS = PAGE_LAYERS.features ?? [];

const FRAME_SCRIPTS = [`${PLUGIN}/server/picker.ts`, `${PLUGIN}/server/frameText.ts`];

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
    rules: replacingImportRule(...refusals),
  }));
}

const MAX_COGNITIVE_COMPLEXITY = 15;

export default defineConfig({
  plugins: ["typescript", "import"],
  jsPlugins: ["eslint-plugin-solid", "eslint-plugin-sonarjs"],
  options: { typeAware: true },
  settings: solidV2.settings,
  rules: {
    ...Object.fromEntries(TYPED_DEFAULTS_NOT_CHOSEN.map((rule) => [`typescript/${rule}`, "off"])),
    "import/no-cycle": "error",
    "sonarjs/cognitive-complexity": ["error", MAX_COGNITIVE_COMPLEXITY],
  },
  overrides: [
    {
      files: NO_TYPE_ASSERTIONS,
      rules: {
        "typescript/consistent-type-assertions": ["error", { assertionStyle: "never" }],
        "typescript/no-explicit-any": "error",
        "typescript/no-non-null-assertion": "error",
      },
    },
    {
      files: NO_TYPE_ASSERTIONS,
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
        "solid/reactivity": ["warn", { customReactiveFunctions: ["translator"] }],
      },
    },
    ...Object.entries(PAGE_LAYERS).map(([folder, refusals]) => ({
      files: [`${PAGE}/${folder}/**`],
      rules: replacingImportRule(...refusals),
    })),
    ...KINDS.map((kind) => ({
      files: [`${PAGE}/features/kinds/${kind}/**`],
      rules: replacingImportRule(
        ...FEATURES_REFUSALS,
        refusal(
          [...KINDS.filter((other) => other !== kind), ...VIEWS],
          `src/features/kinds/${kind}/ imports no other kind and no view: ${VIEWS.join(", ")}`,
        ),
      ),
    })),
    ...VIEWS.map((view) => ({
      files: [`${PAGE}/features/${view}/**`],
      rules: replacingImportRule(
        ...FEATURES_REFUSALS,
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
    {
      files: [`${PLUGIN}/contract/**`],
      rules: replacingImportRule(NOT_IN_CONTRACT),
    },
    { files: [`${PLUGIN}/server/**`], rules: replacingImportRule(NOT_IN_SERVER) },
    ...layersIn("server", SERVER_LAYERS),
    {
      files: FRAME_SCRIPTS,
      rules: replacingImportRule(
        NOT_IN_SERVER,
        refusal(["handlers", "domain", "infra"], "server/picker.ts uses contract/ alone"),
        moduleRefusal(["main", "environment"], "server/picker.ts uses contract/ alone"),
      ),
    },
    { files: [`${PLUGIN}/hooks/**`], rules: replacingImportRule(NOT_IN_MOD) },
    ...layersIn("hooks", MOD_LAYERS),
  ],
});
