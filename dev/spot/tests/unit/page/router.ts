// A case mounts a part under a router of the page's own kind, as the page mounts its routes.
import { afterEach } from "bun:test";
import { createRouter, memoryHistory, type MemoryHistoryAdapter } from "@solidjs/router";
import { createComponent, render } from "@solidjs/web";
import { flush } from "solid-js";
import { settle } from "./browser";

// So that no part follows the next case.
const mounted: Array<() => void> = [];
afterEach(() => {
  for (const dispose of mounted.splice(0)) dispose();
});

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
