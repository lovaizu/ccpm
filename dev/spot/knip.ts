// What knip takes as the page's code that something uses: the files of src/ that the routes and
// Solid's start mode reach.
import type { KnipConfig } from "knip";

export default {
  entry: ["src/routes/**/*.tsx"],
  project: ["src/**/*.{ts,tsx,css}"],
  // dev/scripts/check.sh runs these, which no file of the page imports.
  ignoreDependencies: ["jscpd", "oxfmt"],
} satisfies KnipConfig;
