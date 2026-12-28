import { settle } from "../../browser";
import { expect, test } from "bun:test";
import { flush } from "solid-js";
import { emojiOf, putEmoji } from "../../../../../src/elements/markdownView/emoji";
import { treeOf } from "../../../../../src/elements/markdownView/leaves";
import { toString } from "mdast-util-to-string";

test("Given text with no shortcode, when its emoji are asked, then there are none, at no cost", () => {
  expect(emojiOf("Plain text: no code here.")).toBeUndefined();
});

test("Given text with a shortcode, when its emoji are asked, then none until GitHub's list comes, then the list by name", async () => {
  const before = emojiOf("Done :tada:");
  await settle();
  flush();
  const after = emojiOf("Again :tada:");
  expect([before, after?.tada, after?.["+1"]]).toEqual([undefined, "🎉", "👍"]);
});

test("Given Markdown with known and unknown shortcodes and one in code, when the emoji are put in, then the known ones turn to emoji and the rest stay", () => {
  const tree = treeOf("Ship :rocket: and :nope:, not `:tada:`.");
  putEmoji(tree, { rocket: "🚀", tada: "🎉" });
  expect(toString(tree)).toBe("Ship 🚀 and :nope:, not :tada:.");
});

test("Given a name that only Object's prototype holds, when the emoji are put in, then it stays as it is", () => {
  const tree = treeOf(":toString:");
  putEmoji(tree, { rocket: "🚀" });
  expect(toString(tree)).toBe(":toString:");
});
