// Which color scheme the page shows: the system's light or dark until the user picks one, and the
// one they picked from then on, kept in the browser's storage for the page's address, so that a
// reload shows it again.
import { createColorScheme, createLocalStorage } from "@ui-sdk/core";

/**
 * The page's color scheme, as UI SDK's color scheme keeps it: once given to `Preferences`, it puts
 * `data-color-scheme` on `<html>`, by which App.css picks each token's light or dark value. A value
 * in the storage other than `system`, `light` or `dark` counts as none, so the system's shows.
 */
export const scheme = createColorScheme({
  storage: createLocalStorage("spot:color-scheme"),
  global: true,
});
