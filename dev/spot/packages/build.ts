// What of valibot a plugin's server, mod, and scripts carry in plugins/<plugin>/packages, as the
// plugin's users get only the plugin's folder and install no package: the part that the plugin's
// valibot.ts names, its types, and its license. spot's is the default, and pair's is built by
// `bun packages/build.ts pair`.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import * as v from "valibot";

const PLUGIN = process.argv[2] ?? "spot";
const OUT = join(import.meta.dir, "..", "..", "..", "plugins", PLUGIN, "packages");
const ENTRY = join(import.meta.dir, "..", "..", PLUGIN, "packages", "valibot.ts");
const FOLDER = join(import.meta.dir, "..", "node_modules", "valibot");
const Manifest = v.object({ version: v.string(), license: v.string(), types: v.string() });

const { version, license, types } = v.parse(
  Manifest,
  JSON.parse(readFileSync(join(FOLDER, "package.json"), "utf8")),
);
const built = await Bun.build({ entrypoints: [ENTRY], target: "browser", format: "esm" });
const bundle = await built.outputs[0]?.text();
if (bundle === undefined) throw new Error("build.ts: Bun.build gave no bundle");

const builtBy = `// valibot ${version}, the part of it that ${PLUGIN} uses, as dev/spot/packages/build.ts builds it\n// from dev/${PLUGIN}/packages/valibot.ts. Its license is in LICENSES.md.\n`;
const names = readFileSync(ENTRY, "utf8");
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, "valibot.js"), builtBy + bundle);
// valibot's own types, which valibot.d.ts takes the names of the bundle from. Only spot's are
// read: the type check finds them only beside valibot.js, and nothing checks pair's mod, which
// `claude plugin validate` leaves unchecked as pair names a dependency.
if (PLUGIN === "spot") {
  writeFileSync(join(OUT, "valibot.d.mts"), readFileSync(join(FOLDER, types), "utf8"));
  writeFileSync(
    join(OUT, "valibot.d.ts"),
    builtBy +
      names.slice(names.indexOf("export")).replace(/from "[^"]*valibot"/, 'from "./valibot.mjs"'),
  );
}
// In the form of the page's plugins/spot/dist/LICENSES.md.
writeFileSync(
  join(OUT, "LICENSES.md"),
  `# Licenses\n\n${PLUGIN}'s server, mod, and scripts bundle dependencies which contain the following licenses:\n\n## valibot - ${version} (${license})\n\n${readFileSync(join(FOLDER, "LICENSE.md"), "utf8").trim()}\n`,
);
