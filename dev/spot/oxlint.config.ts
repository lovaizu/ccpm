// What Oxlint holds spot's TypeScript to, the page's and the plugin's: Solid 2's rules, no import
// cycle, no function harder to follow than one reading allows, and each layer of the page importing
// only from the layers below it.
import solidV2 from "eslint-plugin-solid/configs/v2";
import { defineConfig } from "oxlint";

// The page's layers of components, from the top.
const LAYERS = ["layouts", "routes", "features", "elements"];

// A rule that refuses an import of the folders, saying what the folder of the importer may import.
function refusing(folders: string[], message: string) {
  const group = folders.map((folder) => `**/${folder}/**`);
  return { "no-restricted-imports": ["error", { patterns: [{ group, message }] }] };
}

export default defineConfig({
  plugins: ["typescript", "import"],
  jsPlugins: ["eslint-plugin-solid", "eslint-plugin-sonarjs"],
  ignorePatterns: ["**/dist/**", "file-routes.d.ts"],
  settings: solidV2.settings,
  rules: {
    ...solidV2.rules,
    "import/no-cycle": "error",
    // As complexipy's limit for the repository's Python, in pyproject.toml.
    "sonarjs/cognitive-complexity": ["error", 15],
  },
  overrides: [
    // Each layer below the top imports nothing from the layers above it.
    ...LAYERS.slice(1).map((layer, above) => ({
      files: [`**/src/${layer}/**`],
      rules: refusing(
        LAYERS.slice(0, above + 1),
        `src/${layer}/ imports from no layer above it: ${LAYERS.slice(0, above + 1).join(", ")}`,
      ),
    })),
    // The page's state and its API hold what the components draw on, and no component.
    {
      files: ["**/src/state/**", "**/src/api/**"],
      rules: refusing(LAYERS, "src/state/ and src/api/ hold no component and import none"),
    },
  ],
});
