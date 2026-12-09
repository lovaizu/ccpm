import { settle } from "./browser";
import { expect, mock, test } from "bun:test";
import { extname, join, relative } from "node:path";
import { createComponent, render } from "@solidjs/web";
import { buildRouteTree, PageFileSystemRouter, type RouteManifestEntry } from "filesystem-routing";
import { flush } from "solid-js";

// The page's folder, from which filesystem-routing's Vite plugin names each module of a route.
const PAGE = join(import.meta.dir, "..", "..", "..");
// The extensions of the modules that the plugin reads as routes, as it reads them by default.
const EXTENSIONS = ["js", "jsx", "ts", "tsx", "tsrx"];

/** The module of each page that the router loaded, by its file from the page's folder. */
const loaded: string[] = [];

// The routes of src/routes/ as the plugin's own scanner reads them and its tree nests them.
const scanned = await new PageFileSystemRouter({
  dir: join(PAGE, "src", "routes"),
  extensions: EXTENSIONS,
}).buildRoutes();

// A page's route as the plugin delivers it in the virtual module, its module a lazy ref named by its file
// and the exports it picks, whose import the double has load nothing, as only Vite's plugin serves
// a module by the query of its address, and give a page that names its file.
function delivered(entry: RouteManifestEntry & { children?: RouteManifestEntry[] }): unknown {
  const page = entry.$component as { src: string; pick: string[] };
  const file = relative(PAGE, page.src);
  const picked = page.pick.map((name) => `pick=${name}`).join("&");
  return {
    ...entry,
    $component: {
      src: `${file}?${picked}&lang.${extname(file).slice(1)}`,
      import: async () => {
        loaded.push(file);
        return { default: () => file };
      },
    },
    children: entry.children?.map(delivered),
  };
}

mock.module("virtual:file-routes", () => ({
  pageRoutes: buildRouteTree(scanned.filter((entry) => entry.page)).map(delivered),
}));

// Shows the page's router at `path` of the browser's history, and gives what it shows.
async function shownAt(path: string): Promise<string> {
  const { Router } = await import("../../../src/router");
  history.replaceState(null, "", path);
  const page = document.createElement("div");
  const dispose = render(() => createComponent(Router, {}), page);
  flush();
  await settle();
  flush();
  const shown = page.textContent ?? "";
  dispose();
  return shown;
}

test("Given the routes of src/routes/, when the page's router shows the address /, then it loads and shows the page of routes/index.tsx", async () => {
  loaded.length = 0;
  expect([await shownAt("/"), loaded]).toEqual(["src/routes/index.tsx", ["src/routes/index.tsx"]]);
});

test("Given the routes of src/routes/, when the page's router shows an address that names no page, then it shows the page of routes/[...404].tsx", async () => {
  expect(await shownAt("/nowhere")).toBe("src/routes/[...404].tsx");
});
