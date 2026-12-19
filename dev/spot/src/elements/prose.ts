// How each element of rendered Markdown looks, in each of its two looks: a document, as a file of
// the repository reads on GitHub, and compact, as Claude Code's answers read in a thread. A block
// keeps its room around it by its margins, which reach through what the page puts around a leaf, as
// that holds no edge and no padding.

export type Look = "document" | "compact";

// No room after the last block of an element that holds blocks, nor before the first of the whole
// text, whether the page puts something around the block or not: a frame whose number comes first,
// and whose content, last, holds the block.
const ENDS = "[&>:last-child]:mb-0 [&>:last-child>:last-child>:last-child]:mb-0";
const STARTS = "[&>:first-child]:mt-0 [&>:first-child>:last-child>:first-child]:mt-0";

// Code among added words would hide their ground under its own.
const ADDED_WORDS = "bg-tip/20 no-underline [&_code]:bg-transparent";

// What both looks share, by the element's kind: its tag name, or a name for one kind of it.
const SHARED: Record<string, string> = {
  // A heading or a footnote that a link scrolls to lies below the file's header, which sticks.
  root: `break-words ${STARTS} ${ENDS} [&_[id]]:scroll-mt-14`,
  "p.tight": "mb-0",
  ul: "list-disc pl-8",
  ol: "list-decimal pl-8",
  li: `[&+li]:mt-1 [&_ol]:mb-0 [&_ul]:mb-0 ${ENDS}`,
  "li.task": "list-none",
  "input.task": "-ml-6 mr-1.5 align-middle",
  blockquote: `border-l-4 border-rule pl-4 text-ink-muted ${ENDS}`,
  details: ENDS,
  // What the page puts around the summary's text runs on the line of its marker.
  summary: "cursor-pointer [&>div]:inline-block",
  "alert.body": ENDS,
  a: "underline decoration-input underline-offset-2 hover:decoration-ink",
  code: "rounded-control bg-hover px-1.5 py-0.5 font-mono text-[0.85em]",
  kbd: "rounded-control border border-b-2 border-input bg-raised px-1.5 font-mono text-[0.85em]",
  img: "inline max-w-full",
  strong: "font-semibold",
  b: "font-semibold",
  em: "italic",
  i: "italic",
  del: "line-through",
  s: "line-through",
  strike: "line-through",
  // Words that a diff added or removed, in the hues of an added and a removed block, with the
  // room of a space between removed words and the added words right after them.
  "ins.change": ADDED_WORDS,
  "ins.change.apart": `${ADDED_WORDS} ml-[0.25em]`,
  "del.change": "text-danger line-through",
  sup: "text-[0.75em]",
  sub: "text-[0.75em]",
  "h2.hidden": "sr-only",
  section: "border-t border-rule pt-4 text-small text-ink-muted",
  table: "w-max max-w-full border-collapse",
  "table.frame": "overflow-x-auto",
  th: "border border-rule px-3 py-1.5 text-left font-semibold",
  td: "border border-rule px-3 py-1.5",
  // A cell of a Markdown table, whose content takes its padding, so that what the page puts around
  // it fills the cell.
  "th.cell": "h-px border border-rule p-0 text-left font-semibold",
  "td.cell": "h-px border border-rule p-0",
  "td.content": "px-3 py-1.5",
  tr: "[tbody>&:nth-child(2n)]:bg-canvas",
};

const LOOKS: Record<Look, Record<string, string>> = {
  document: {
    root: "text-document",
    h1: "mt-6 mb-4 border-b border-rule pb-2 text-heading-1 font-semibold",
    h2: "mt-6 mb-4 border-b border-rule pb-2 text-heading-2 font-semibold",
    h3: "mt-6 mb-4 text-heading-3 font-semibold",
    h4: "mt-6 mb-4 font-semibold",
    h5: "mt-6 mb-4 text-body font-semibold",
    h6: "mt-6 mb-4 text-body font-semibold text-ink-muted",
    // A heading of a JSON document below the third level, whose level shows by its indent, as
    // Markdown's smaller and fainter h5 and h6 would read below a pair's bold name.
    "h.deep": "mt-6 mb-4 text-[1.125rem]/7 font-semibold",
    // A list of a JSON document, indented only as far as its bullet needs, as each of its levels
    // already takes an indent and a deep file in a narrow pane would leave its words no room.
    "ul.json": "list-disc pl-5",
    block: "mb-4",
    hr: "my-6 h-0.5 border-0 bg-rule",
    section: "mt-8",
  },
  compact: {
    root: "text-body",
    h1: "mt-3 mb-2 text-title font-semibold",
    h2: "mt-3 mb-2 text-title font-semibold",
    h3: "mt-3 mb-2 font-semibold",
    h4: "mt-3 mb-2 font-semibold",
    h5: "mt-3 mb-2 font-semibold",
    h6: "mt-3 mb-2 font-semibold text-ink-muted",
    block: "mb-2",
    hr: "my-3 border-rule",
    section: "mt-4",
  },
};

const BLOCKS = new Set([
  "p",
  "ul",
  "ul.json",
  "ol",
  "blockquote",
  "details",
  "pre",
  "table.frame",
  "alert",
  "dl",
  "picture.block",
  "div",
]);

export function classOf(kind: string, look: Look): string {
  const room = BLOCKS.has(kind) ? LOOKS[look].block : undefined;
  return [SHARED[kind], LOOKS[look][kind], room].filter((part) => part !== undefined).join(" ");
}
