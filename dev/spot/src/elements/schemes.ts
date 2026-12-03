// When the colors of the page's tokens change: as the scheme that the page puts on `<html>` changes,
// by which src/App.css picks each token's value, or the system's, which the page follows until the
// user picks one.
import { createSignal } from "solid-js";

const [changes, setChanges] = createSignal(0);
let watching = false;

/**
 * Gives, tracked, a count of the changes to the scheme in use since the page started to watch for
 * them, which it does from the first call on, once for the whole page, so that what reads the
 * tokens' colors runs again as they change.
 */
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

/**
 * Gives, tracked, whether the page shows its dark scheme: the one the user picked, or else the
 * system's.
 */
export function isDark(): boolean {
  schemeChanges();
  const picked = document.documentElement.dataset.colorScheme;
  if (picked === "dark" || picked === "light") return picked === "dark";
  return matchMedia("(prefers-color-scheme: dark)").matches;
}
