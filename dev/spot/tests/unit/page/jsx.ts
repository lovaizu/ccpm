import { plugin } from "bun";
import { join } from "node:path";
import { transform } from "@solidjs/compiler";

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
