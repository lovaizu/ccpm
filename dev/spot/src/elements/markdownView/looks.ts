export type Look = "document" | "compact";

const NO_MARGIN_AFTER_LAST = "[&>:last-child]:mb-0 [&>:last-child>:last-child>:last-child]:mb-0";
const NO_MARGIN_BEFORE_FIRST =
  "[&>:first-child]:mt-0 [&>:first-child>:last-child>:first-child]:mt-0";

const ADDED_WORDS = "bg-tip/20 no-underline [&_code]:bg-transparent";

const SHARED: Record<string, string> = {
  root: `break-words ${NO_MARGIN_BEFORE_FIRST} ${NO_MARGIN_AFTER_LAST} [&_[id]]:scroll-mt-14`,
  "p.tight": "mb-0",
  ul: "list-disc pl-8",
  ol: "list-decimal pl-8",
  li: `[&+li]:mt-1 [&_ol]:mb-0 [&_ul]:mb-0 ${NO_MARGIN_AFTER_LAST}`,
  "li.task": "list-none",
  "input.task": "-ml-6 mr-1.5 align-middle",
  blockquote: `border-l-4 border-rule pl-4 text-ink-muted ${NO_MARGIN_AFTER_LAST}`,
  details: NO_MARGIN_AFTER_LAST,
  summary: "cursor-pointer [&>div]:inline-block",
  "alert.body": NO_MARGIN_AFTER_LAST,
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
    "h.deep": "mt-6 mb-4 text-heading-deep font-semibold",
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
