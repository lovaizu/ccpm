// Which emoji a shortcode of rendered Markdown, such as `:tada:`, stands for, by GitHub's own list,
// gemoji, fetched only once a text holds what may be a shortcode, as the list is larger than the
// rest of the page's Markdown.
import type { Nodes, Root } from "mdast";
import type { Accessor } from "solid-js";
import { createLasting } from "../state/lasting";

const SHORTCODE = /:([a-z0-9_+-]+):/g;

let emojiByName: Accessor<Record<string, string> | undefined> | undefined;

export function emojiOf(text: string): Record<string, string> | undefined {
  if (!new RegExp(SHORTCODE.source).test(text)) return undefined;
  emojiByName ??= createLasting(() => import("gemoji").then((module) => module.nameToEmoji));
  return emojiByName();
}

export function withoutShortcodes(text: string): string {
  return text.replaceAll(SHORTCODE, "");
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
