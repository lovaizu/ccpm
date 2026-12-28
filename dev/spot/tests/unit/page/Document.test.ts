import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const SOURCE = join(import.meta.dir, "../../../src");
const sourceOf = (file: string) => readFileSync(join(SOURCE, file), "utf-8");

function lightAndDarkOf(token: string): string[] {
  const colors = new RegExp(`${token}: light-dark\\((#\\w+), (#\\w+)\\)`).exec(sourceOf("App.css"));
  return colors?.slice(1) ?? [];
}

test("Given the tab's icon, an image of its own that reads no CSS variable, when its colors are compared with the page's tokens, then each scheme's are the spot's and the one on it", () => {
  const [spot, spotOnDark] = lightAndDarkOf("--color-spot");
  const [onSpot, onSpotOnDark] = lightAndDarkOf("--color-on-spot");
  expect(sourceOf("Document.tsx")).toContain(
    `<style>rect{fill:${spot}}circle{fill:${onSpot}}" +\n  "@media (prefers-color-scheme:dark){rect{fill:${spotOnDark}}circle{fill:${onSpotOnDark}}}</style>`,
  );
});
