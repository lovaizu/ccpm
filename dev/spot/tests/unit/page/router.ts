// A router of the page's own kind that a test mounts a part under, as the page mounts its routes:
// at the address `url` of a history held in memory, the part running as the page of `/`, until
// the test ends.
import { afterEach } from "bun:test";
import { createRouter, memoryHistory, type MemoryHistoryAdapter } from "@solidjs/router";
import { createComponent, render } from "@solidjs/web";
import { flush } from "solid-js";
import { settle } from "./browser";

// The parts that a test mounted, which go once it ends, so that none of them follows the next test.
const mounted: Array<() => void> = [];
afterEach(() => {
  for (const dispose of mounted.splice(0)) dispose();
});

/** Mounts `part` as the page at `url`, and gives the history, once the page has settled. */
export async function mountAt(url: string, part: () => void): Promise<MemoryHistoryAdapter> {
  const history = memoryHistory(url);
  const Router = createRouter({
    routes: [
      {
        path: "/",
        component: () => {
          part();
          return null;
        },
      },
    ],
    history,
  });
  mounted.push(render(() => createComponent(Router, {}), document.createElement("div")));
  flush();
  await settle();
  return history;
}
