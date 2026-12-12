// Which emoji a shortcode of rendered Markdown, such as `:tada:`, stands for, by GitHub's own list,
// gemoji, fetched only once a text holds what may be a shortcode, as the list is larger than the
// rest of the page's Markdown.
import type { Nodes, Root } from "mdast";
import { createSignal } from "solid-js";

const SHORTCODE = /:([a-z0-9_+-]+):/g;

const [emojiByName, setEmojiByName] = createSignal<Record<string, string>>();
let fetching = false;

export function emojiOf(text: string): Record<string, string> | undefined {
  if (!new RegExp(SHORTCODE.source).test(text)) return undefined;
  if (!fetching) {
    fetching = true;
    void import("gemoji").then((module) => setEmojiByName(module.nameToEmoji));
  }
  return emojiByName();
}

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
