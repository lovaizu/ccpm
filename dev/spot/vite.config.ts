import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import solid from "@solidjs/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { fileRoutes } from "filesystem-routing/vite";
import { defineConfig } from "vite";

const DIST = "../../plugins/spot/dist";
const LICENSES = "LICENSES.md";
const CSS_PACKAGES = ["tailwindcss"];
const KATEX_STYLES = /\/katex\/dist\/katex\.min\.css$/;
const OLD_FONTS = /,url\([^)]+\.(?:woff|ttf)\) format\("(?:woff|truetype)"\)/g;
const LICENSE_FILE = /^(?:licen[cs]e|copying)/i;
const LICENSE_ONLY = /^(?:licen[cs]e|copying)(?:\.(?:md|txt))?$/i;
const PACKAGE_FOLDER = /^(.*\/node_modules\/(?:@[^/]+\/)?[^/]+)\//;
const UNLOADED = [
  /^shiki\/langs$/,
  /^shiki\/wasm$/,
  /^shiki\/engine\/oniguruma$/,
  /^@pierre\/theming\/themes$/,
  /^@pierre\/highlights\/themes\/loader$/,
  /^\.\/backends\/highlights\.js$/,
];
const UNLOADED_ID = "\0spot-unloaded:";
const COPIED = [
  {
    modules: /\/@shikijs\/themes\/dist\/catppuccin-[a-z]+\.mjs$/,
    name: "Catppuccin for VSCode",
    source: "https://github.com/catppuccin/vscode",
    license: "MIT",
    file: "licenses/catppuccin-vscode.txt",
  },
];

function licenseText(folder: string): string | undefined {
  const files = readdirSync(folder)
    .filter((file) => LICENSE_FILE.test(file))
    .toSorted();
  const file = files.find((name) => LICENSE_ONLY.test(name)) ?? files[0];
  return file === undefined ? undefined : readFileSync(join(folder, file), "utf-8").trim();
}

function licenseSection(folder: string): [string, string] {
  const { name, version, license } = JSON.parse(
    readFileSync(join(folder, "package.json"), "utf-8"),
  );
  const text = licenseText(folder);
  const section = `\n## ${name} - ${version}${license ? ` (${license})` : ""}\n${text === undefined ? "" : `\n${text}\n`}`;
  return [`${name}@${version}`, section];
}

function copiedSections(moduleIds: string[]): [string, string][] {
  return COPIED.filter((work) => moduleIds.some((id) => work.modules.test(id))).map((work) => {
    const text = readFileSync(join(import.meta.dirname, work.file), "utf-8").trim();
    return [work.name, `\n## ${work.name} (${work.license})\n\n${work.source}\n\n${text}\n`];
  });
}

function bundledFolders(moduleIds: string[]): string[] {
  const require = createRequire(import.meta.url);
  const css = CSS_PACKAGES.map((name) => dirname(require.resolve(`${name}/package.json`)));
  const js = moduleIds.flatMap((id) => PACKAGE_FOLDER.exec(id)?.[1] ?? []);
  return [...new Set([...js, ...css])];
}

const PLUGIN_VALIBOT = /\/packages\/valibot\.js$/;

export default defineConfig({
  plugins: [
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
      name: "spot:valibot",
      enforce: "pre",
      resolveId(id) {
        return PLUGIN_VALIBOT.test(id)
          ? this.resolve("valibot", join(import.meta.dirname, "vite.config.ts"))
          : undefined;
      },
    },
    {
      name: "spot:dist",
      enforce: "post",
      configEnvironment(name, config) {
        if (name === "client") config.build = { ...config.build, outDir: DIST, emptyOutDir: true };
      },
    },
    {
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
  optimizeDeps: { exclude: ["@ui-sdk/core"] },
  build: {
    target: "esnext",
    assetsInlineLimit: 0,
    license: false,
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
