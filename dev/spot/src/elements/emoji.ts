// Which emoji a shortcode of rendered Markdown, such as `:tada:`, stands for, by GitHub's own list,
// gemoji, fetched only once a text holds what may be a shortcode, as the list is larger than the
// rest of the page's Markdown.
import type { Nodes, Root } from "mdast";
import { type Accessor, createMemo, createRoot, runWithOwner } from "solid-js";

const SHORTCODE = /:([a-z0-9_+-]+):/g;

// Made at the first text that asks, apart from it, so that the list stays once that text is gone.
let emojiByName: Accessor<Record<string, string> | undefined> | undefined;

export function emojiOf(text: string): Record<string, string> | undefined {
  if (!new RegExp(SHORTCODE.source).test(text)) return undefined;
  emojiByName ??= runWithOwner(null, () =>
    createRoot(() =>
      createMemo(() => import("gemoji").then((module) => module.nameToEmoji), {
        loadingValue: undefined,
      }),
    ),
  );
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
