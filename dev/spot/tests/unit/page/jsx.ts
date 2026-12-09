// What bun test loads before each file of spot's unit tests, by dev/spot/bunfig.toml: the
// compiler of Solid's JSX in the page's .tsx modules, the one that Solid's Vite plugin runs as it
// builds the page for the browser, so that a test mounts a part of the page as the browser runs it.
import { plugin } from "bun";
import { join } from "node:path";
import { transform } from "@solidjs/compiler";

// The page's modules that hold JSX.
const PAGE_JSX = new RegExp(`^${join(import.meta.dir, "..", "..", "..", "src")}/.+\\.tsx$`);

plugin({
  name: "spot page jsx",
  setup(build) {
    build.onLoad({ filter: PAGE_JSX }, async ({ path }) => ({
      contents: transform(await Bun.file(path).text(), { filename: path, generate: "dom" }).code,
      loader: "ts",
    }));
  },
});
