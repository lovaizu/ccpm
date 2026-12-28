import { readdirSync } from "node:fs";
import solidV2 from "eslint-plugin-solid/configs/v2";
import { defineConfig, type DummyRuleMap } from "oxlint";

const fromOutsideTheSettingsFolder = (path: string) => `**/${path}`;
const PAGE = fromOutsideTheSettingsFolder("dev/spot/src");
const PLUGIN = fromOutsideTheSettingsFolder("plugins/spot");
const KINDS = readdirSync(new URL("../../spot/src/features/kinds/", import.meta.url), {
  withFileTypes: true,
})
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);
const VIEWS = ["file", "diff"];
const ASSERTING_NOTHING = [
  ...["contract", "server", "hooks"].map((part) => `${PLUGIN}/${part}/**`),
  `${PAGE}/**`,
  fromOutsideTheSettingsFolder("dev/spot/tests/**"),
];
const UNTYPED_AS_NO_PUSH_HAS_THE_DECLARATIONS_OF_CLAUDE_CODE = [
  `${PLUGIN}/hooks/**`,
  fromOutsideTheSettingsFolder("dev/spot/tests/unit/hooks/**"),
];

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

function folderlessModuleRefusal(modules: string[], message: string): Refusal {
  return { group: modules.map((module) => `**/${module}`), message };
}

function valuesOnly(refused: Refusal): Refusal {
  return { ...refused, allowTypeImports: true };
}

function refusing(...refusals: Refusal[]): DummyRuleMap {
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

function pageLayer(folder: string, refused: string[], typesOnly: string[] = []): Refusal[] {
  const may = `src/${folder}/ may not import this, by the dependency rule`;
  return [
    NOT_IN_PAGE,
    ...(refused.length > 0 ? [refusal(refused, may)] : []),
    ...(typesOnly.length > 0 ? [valuesOnly(refusal(typesOnly, `${may}, but for its types`))] : []),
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

function layerRefusalsThatALaterOverrideReplaces(folder: string): Refusal[] {
  return PAGE_LAYERS[folder] ?? [];
}

const RUN_IN_THE_FRAME_WITH_THE_CONTRACT_ALONE = [
  `${PLUGIN}/server/picker.ts`,
  `${PLUGIN}/server/frameText.ts`,
];
const COGNITIVE_COMPLEXITY_LIMIT_OF_THE_PYTHON = 15;
const CALL_WHAT_THEY_GET_IN_THE_CALLERS_SCOPE_AS_CREATE_FUNCTIONS_DO = ["translator"];

const SERVER_LAYERS = {
  handlers: [
    NOT_IN_SERVER,
    refusal(["infra"], "server/handlers/ imports server/domain/ alone of the server"),
    folderlessModuleRefusal(["main", "environment"], "server/handlers/ imports nothing above it"),
  ],
  domain: [
    NOT_IN_SERVER,
    valuesOnly(refusal(["infra"], "server/domain/ takes of server/infra/ its types alone")),
    refusal(["handlers"], "server/domain/ imports nothing above it"),
    folderlessModuleRefusal(["main", "environment"], "server/domain/ imports nothing above it"),
  ],
  infra: [
    NOT_IN_SERVER,
    refusal(["handlers", "domain"], "server/infra/ imports nothing above it"),
    folderlessModuleRefusal(["main", "environment"], "server/infra/ imports nothing above it"),
  ],
};

const MOD_LAYERS = {
  domain: [
    NOT_IN_MOD,
    valuesOnly(refusal(["infra"], "hooks/domain/ takes of hooks/infra/ its types alone")),
    folderlessModuleRefusal(["register", "lifecycle"], "hooks/domain/ imports nothing above it"),
  ],
  infra: [
    NOT_IN_MOD,
    refusal(["domain"], "hooks/infra/ imports nothing above it"),
    folderlessModuleRefusal(["register", "lifecycle"], "hooks/infra/ imports nothing above it"),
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
    ...Object.fromEntries(TYPED_DEFAULTS_NOT_CHOSEN.map((rule) => [`typescript/${rule}`, "off"])),
    "import/no-cycle": "error",
    "sonarjs/cognitive-complexity": ["error", COGNITIVE_COMPLEXITY_LIMIT_OF_THE_PYTHON],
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
      excludeFiles: UNTYPED_AS_NO_PUSH_HAS_THE_DECLARATIONS_OF_CLAUDE_CODE,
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
        "solid/reactivity": [
          "warn",
          {
            customReactiveFunctions: CALL_WHAT_THEY_GET_IN_THE_CALLERS_SCOPE_AS_CREATE_FUNCTIONS_DO,
          },
        ],
      },
    },
    ...Object.entries(PAGE_LAYERS).map(([folder, refusals]) => ({
      files: [`${PAGE}/${folder}/**`],
      rules: refusing(...refusals),
    })),
    ...KINDS.map((kind) => ({
      files: [`${PAGE}/features/kinds/${kind}/**`],
      rules: refusing(
        ...layerRefusalsThatALaterOverrideReplaces("features"),
        refusal(
          [...KINDS.filter((other) => other !== kind), ...VIEWS],
          `src/features/kinds/${kind}/ imports no other kind and no view: ${VIEWS.join(", ")}`,
        ),
      ),
    })),
    ...VIEWS.map((view) => ({
      files: [`${PAGE}/features/${view}/**`],
      rules: refusing(
        ...layerRefusalsThatALaterOverrideReplaces("features"),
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
    {
      files: RUN_IN_THE_FRAME_WITH_THE_CONTRACT_ALONE,
      rules: refusing(
        NOT_IN_SERVER,
        refusal(["handlers", "domain", "infra"], "server/picker.ts uses contract/ alone"),
        folderlessModuleRefusal(["main", "environment"], "server/picker.ts uses contract/ alone"),
      ),
    },
    { files: [`${PLUGIN}/hooks/**`], rules: refusing(NOT_IN_MOD) },
    ...layersIn("hooks", MOD_LAYERS),
  ],
});
