import "../browser";
import { expect, test } from "bun:test";
import { flush } from "solid-js";
import { isDark, schemeChanges } from "../../../../src/elements/schemes";

test("Given the user picked dark, then light, when the page asks, then it shows dark, then light, each change counted", async () => {
  const start = schemeChanges();
  document.documentElement.dataset.colorScheme = "dark";
  await new Promise((resolve) => setTimeout(resolve, 0));
  flush();
  const dark = [isDark(), schemeChanges()];
  document.documentElement.dataset.colorScheme = "light";
  await new Promise((resolve) => setTimeout(resolve, 0));
  flush();
  expect([dark, [isDark(), schemeChanges()]]).toEqual([
    [true, start + 1],
    [false, start + 2],
  ]);
});

// The scheme of the system that the browser reports, as happy-dom's settings give it.
function systemPrefers(scheme: "light" | "dark"): void {
  (
    window as unknown as { happyDOM: { settings: { device: { prefersColorScheme: string } } } }
  ).happyDOM.settings.device.prefersColorScheme = scheme;
}

test("Given no scheme picked and a dark system, when the page asks whether it shows dark, then it does", () => {
  delete document.documentElement.dataset.colorScheme;
  systemPrefers("dark");
  expect(isDark()).toBe(true);
});

test("Given no scheme picked and a light system, when the page asks whether it shows dark, then it doesn't", () => {
  delete document.documentElement.dataset.colorScheme;
  systemPrefers("light");
  expect(isDark()).toBe(false);
});
