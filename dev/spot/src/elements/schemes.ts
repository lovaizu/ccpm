// When the colors of the page's tokens change.
import { createSignal } from "solid-js";

const [changes, setChanges] = createSignal(0);
let watching = false;

/** So that what reads the tokens' colors runs again as they change. */
export function schemeChanges(): number {
  if (!watching) {
    watching = true;
    const changed = () => setChanges((count) => count + 1);
    new MutationObserver(changed).observe(document.documentElement, {
      attributeFilter: ["data-color-scheme"],
    });
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", changed);
  }
  return changes();
}

export function isDark(): boolean {
  schemeChanges();
  const picked = document.documentElement.dataset.colorScheme;
  if (picked === "dark" || picked === "light") return picked === "dark";
  return matchMedia("(prefers-color-scheme: dark)").matches;
}
