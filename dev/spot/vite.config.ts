// How the page is built: Solid in client mode, with the routes of src/routes/ and Tailwind's
// classes, into the plugin's dist/, which spot's server hands to the browser, with the licenses of
// the packages that the page bundles.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import solid from "@solidjs/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { fileRoutes } from "filesystem-routing/vite";
import { defineConfig } from "vite";

// Where spot's server/index.ts reads the page from.
const DIST = "../../plugins/spot/dist";
// The licenses of the bundled packages, in the page's folder, which Claude Code installs with it.
const LICENSES = "LICENSES.md";
// Packages that reach the page only through its CSS, which Vite's list of licenses leaves out, as
// it lists the packages of the page's JavaScript.
const CSS_PACKAGES = ["tailwindcss"];

// A package's section of the licenses, in the form of Vite's.
function licenseSection(name: string): string {
  const folder = dirname(createRequire(import.meta.url).resolve(`${name}/package.json`));
  const { version, license } = JSON.parse(readFileSync(join(folder, "package.json"), "utf-8"));
  const text = readFileSync(join(folder, "LICENSE"), "utf-8").trim();
  return `\n## ${name} - ${version} (${license})\n\n${text}\n`;
}

export default defineConfig({
  plugins: [
    // `extensions` has the plugin compile the `?pick=` route modules that fileRoutes emits.
    solid({ start: true, extensions: [".jsx", ".tsx"] }),
    fileRoutes({ types: true }),
    tailwindcss(),
    {
      // Solid's plugin sets the page's folder to dist/client, so this one, after it, moves it.
      name: "spot:dist",
      enforce: "post",
      configEnvironment(name, config) {
        if (name === "client") config.build = { ...config.build, outDir: DIST, emptyOutDir: true };
      },
    },
    {
      // After Vite writes its list of the licenses, this one adds the packages of the CSS to it.
      name: "spot:licenses",
      generateBundle: {
        order: "post",
        handler(_, bundle) {
          const list = bundle[LICENSES];
          if (list?.type !== "asset") return;
          list.source = `${String(list.source)}${CSS_PACKAGES.map(licenseSection).join("")}`;
        },
      },
    },
  ],
  // UI SDK's components and the app share one copy of its core, as UI SDK's installation says.
  optimizeDeps: { exclude: ["@ui-sdk/core"] },
  build: { target: "esnext", assetsInlineLimit: 0, license: { fileName: LICENSES } },
});
