// Which emoji a shortcode of rendered Markdown, such as `:tada:`, stands for, by GitHub's own list,
// gemoji, fetched only once a text holds what may be a shortcode, as the list is larger than the
// rest of the page's Markdown.
import type { Nodes, Root } from "mdast";
import { createSignal } from "solid-js";

// What may be a shortcode: a name of gemoji's letters between colons.
const SHORTCODE = /:([a-z0-9_+-]+):/g;

const [emojiByName, setEmojiByName] = createSignal<Record<string, string>>();
let fetching = false;

/**
 * Gives, tracked, the emoji of each shortcode by its name, or undefined until they've come, where
 * `text` holds what may be a shortcode, fetching them the first time it does; or undefined, at no
 * cost, where it holds none.
 */
export function emojiOf(text: string): Record<string, string> | undefined {
  if (!new RegExp(SHORTCODE.source).test(text)) return undefined;
  if (!fetching) {
    fetching = true;
    void import("gemoji").then((module) => setEmojiByName(module.nameToEmoji));
  }
  return emojiByName();
}

/**
 * Puts in place of each shortcode in the text of `tree`, outside its code and its math, the emoji
 * that `emoji` gives it, leaving a name that it doesn't hold as it is.
 */
export function putEmoji(tree: Root, emoji: Record<string, string>): void {
  const visit = (node: Nodes) => {
    if (node.type === "text") {
      node.value = node.value.replace(SHORTCODE, (code, name: string) =>
        Object.hasOwn(emoji, name)
          ? (emoji[name] ?? /* istanbul ignore next -- hasOwn found the name */ code)
          : code,
      );
    }
    if ("children" in node) node.children.forEach(visit);
  };
  visit(tree);
}
