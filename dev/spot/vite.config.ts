// How the page is built: Solid in client mode, with the routes of src/routes/ and Tailwind's
// classes, into the plugin's dist/, which spot's server hands to the browser, with the licenses of
// the packages that the page bundles and of the works that they copy in, and none of the modules
// that a package loads only for what the page never asks of it.
import { readdirSync, readFileSync } from "node:fs";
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
// Packages that reach the page only through its CSS, which the page's JavaScript doesn't name.
const CSS_PACKAGES = ["tailwindcss"];
// KaTeX's styles, which name each of its fonts in three formats, and the older two among them, which
// every browser that runs the page reads in WOFF2 too, so the page carries the fonts in WOFF2 alone.
const KATEX_STYLES = /\/katex\/dist\/katex\.min\.css$/;
const OLD_FONTS = /,url\([^)]+\.(?:woff|ttf)\) format\("(?:woff|truetype)"\)/g;
// A package's license file, as Vite finds one by the start of its name.
const LICENSE_FILE = /^(?:licen[cs]e|copying)/i;
// A license file named only as one, such as LICENSE or LICENSE.md, which a package may hold beside
// another file whose name starts the same, such as cytoscape's license-update.mjs.
const LICENSE_ONLY = /^(?:licen[cs]e|copying)(?:\.(?:md|txt))?$/i;
// The folder of the package that holds a bundled module, its name and its scope's in the path.
const PACKAGE_FOLDER = /^(.*\/node_modules\/(?:@[^/]+\/)?[^/]+)\//;
// The modules that @pierre/diffs loads only for what the page never asks of it: every grammar and
// theme that Shiki bundles, and Shiki's engine in WebAssembly, as the page hands it its own grammars
// and Catppuccin's themes and the page's Content-Security-Policy runs no WebAssembly; and the
// Highlights highlighter and its themes, as the page highlights with Shiki. Each would make files of
// the page that no one loads, the grammars alone doubling it.
const UNLOADED = [
  /^shiki\/langs$/,
  /^shiki\/wasm$/,
  /^shiki\/engine\/oniguruma$/,
  /^@pierre\/theming\/themes$/,
  /^@pierre\/highlights\/themes\/loader$/,
  /^\.\/backends\/highlights\.js$/,
];
// The start of the id of the module that stands in for each of UNLOADED.
const UNLOADED_ID = "\0spot-unloaded:";
// The works of other authors that a bundled package copies in, whose licenses the package's own
// license file leaves out: the section of each, by the modules that hold it, its source, and the
// file of its license text in licenses/. @shikijs/themes copies its Catppuccin themes from
// Catppuccin's VS Code theme.
const COPIED = [
  {
    modules: /\/@shikijs\/themes\/dist\/catppuccin-[a-z]+\.mjs$/,
    name: "Catppuccin for VSCode",
    source: "https://github.com/catppuccin/vscode",
    license: "MIT",
    file: "licenses/catppuccin-vscode.txt",
  },
];

// The text of the license file in a package's `folder`, the file named only as a license first, then
// the first in the order of their names, whichever folder order the machine's file system gives, or
// undefined where it holds none.
function licenseText(folder: string): string | undefined {
  const files = readdirSync(folder)
    .filter((file) => LICENSE_FILE.test(file))
    .toSorted();
  const file = files.find((name) => LICENSE_ONLY.test(name)) ?? files[0];
  return file === undefined ? undefined : readFileSync(join(folder, file), "utf-8").trim();
}

// A package's section of the licenses, as Vite writes it, from the package's `folder`, by its name
// and version, `name@version`, as Vite orders the sections and gives each package one.
function licenseSection(folder: string): [string, string] {
  const { name, version, license } = JSON.parse(
    readFileSync(join(folder, "package.json"), "utf-8"),
  );
  const text = licenseText(folder);
  const section = `\n## ${name} - ${version}${license ? ` (${license})` : ""}\n${text === undefined ? "" : `\n${text}\n`}`;
  return [`${name}@${version}`, section];
}

// The section of each copied work of COPIED that a module of `moduleIds` holds, keyed by its name,
// with its source and its license's text.
function copiedSections(moduleIds: string[]): [string, string][] {
  return COPIED.filter((work) => moduleIds.some((id) => work.modules.test(id))).map((work) => {
    const text = readFileSync(join(import.meta.dirname, work.file), "utf-8").trim();
    return [work.name, `\n## ${work.name} (${work.license})\n\n${work.source}\n\n${text}\n`];
  });
}

// The folder of each package that the page bundles, its JavaScript's and its CSS's.
function bundledFolders(moduleIds: string[]): string[] {
  const require = createRequire(import.meta.url);
  const css = CSS_PACKAGES.map((name) => dirname(require.resolve(`${name}/package.json`)));
  const js = moduleIds.flatMap((id) => PACKAGE_FOLDER.exec(id)?.[1] ?? []);
  return [...new Set([...js, ...css])];
}

export default defineConfig({
  plugins: [
    // `extensions` has the plugin compile the `?pick=` route modules that fileRoutes emits.
    solid({ start: true, extensions: [".jsx", ".tsx"] }),
    fileRoutes({ types: true }),
    tailwindcss(),
    {
      name: "spot:katex-fonts",
      enforce: "pre",
      transform(code, id) {
        return KATEX_STYLES.test(id) ? code.replace(OLD_FONTS, "") : undefined;
      },
    },
    {
      // A module of UNLOADED, imported from @pierre/diffs, which fails where it's ever loaded.
      name: "spot:diffs-unloaded",
      enforce: "pre",
      resolveId(id, importer) {
        const fromDiffs = importer?.includes("/node_modules/@pierre/diffs/") === true;
        return fromDiffs && UNLOADED.some((module) => module.test(id))
          ? `${UNLOADED_ID}${id}`
          : undefined;
      },
      load(id) {
        if (!id.startsWith(UNLOADED_ID)) return undefined;
        const message = `spot's page doesn't carry ${id.slice(UNLOADED_ID.length)}, which @pierre/diffs asked for`;
        return `throw new Error(${JSON.stringify(message)});`;
      },
    },
    {
      // Solid's plugin sets the page's folder to dist/client, so this one, after it, moves it.
      name: "spot:dist",
      enforce: "post",
      configEnvironment(name, config) {
        if (name === "client") config.build = { ...config.build, outDir: DIST, emptyOutDir: true };
      },
    },
    {
      // The list of the licenses, in the form of Vite's, which this one writes in place of Vite's
      // own, as Vite takes a package's first file whose name starts as a license's in the order the
      // file system gives, which differs from machine to machine, and lists only the packages of the
      // page's JavaScript, with none of the works that they copy in.
      name: "spot:licenses",
      applyToEnvironment: (environment) => environment.name === "client",
      generateBundle(_, bundle) {
        const moduleIds = Object.values(bundle).flatMap((file) =>
          file.type === "chunk" ? file.moduleIds : [],
        );
        const sections = new Map([
          ...bundledFolders(moduleIds).map(licenseSection),
          ...copiedSections(moduleIds),
        ]);
        const keys = [...sections.keys()].toSorted();
        this.emitFile({
          type: "asset",
          fileName: LICENSES,
          source: `# Licenses\n\nThe app bundles dependencies which contain the following licenses:\n${keys.map((key) => sections.get(key)).join("")}`,
        });
      },
    },
  ],
  // UI SDK's components and the app share one copy of its core, as UI SDK's installation says.
  optimizeDeps: { exclude: ["@ui-sdk/core"] },
  build: {
    target: "esnext",
    assetsInlineLimit: 0,
    license: false,
    // The chunks that hold the code of packages, apart from the entry's chunk that holds the page's
    // own. A chunk's name holds a hash of its content and of the names of the chunks that it imports,
    // so a chunk that imports the entry's chunk, even through others, takes a new name at every change
    // to the page. Vite's helper that loads a lazy chunk, which the lazy chunks of mermaid call, takes
    // a chunk of its own, and so does Rolldown's runtime, which Rolldown splits off itself once a group
    // is set. The packages that the page loads at its start, which a lazy chunk of a package such as
    // UI SDK's sheet calls, take another.
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: "runtime", test: /^\0vite\/preload-helper\.js$/ },
            { name: "vendor", test: /[\\/]node_modules[\\/]/, tags: ["$initial"] },
          ],
        },
      },
    },
  },
});
