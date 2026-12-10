// How Markdown reads on the page, rendered as GitHub renders it, and which of its parts the caller
// shows its own way.
import type { JSX } from "@solidjs/web";
import { dynamic } from "@solidjs/web";
import type { Element, ElementContent, Root as HastRoot } from "hast";
import type { Code, Root } from "mdast";
import { toString } from "mdast-util-to-string";
import { find, html } from "property-information";
import { createMemo, Show } from "solid-js";
import { t } from "../i18n/language";
import Alert from "./Alert";
import CodeBlock from "./CodeBlock";
import Diagram from "./Diagram";
import { emojiOf, putEmoji } from "./emoji";
import Formula from "./Formula";
import { yamlReaderOf } from "./frontmatter";
import { drawingOf, type Leaf, leavesIn, treeOf, unrenderedOf } from "./leaves";
import { namedIn, repositoryPathOf, targetOf } from "./links";
import { classOf, type Look } from "./prose";
import RemoteImage from "./RemoteImage";
import { type Labels, type Mark, type Rendered, renderedOf, takeAlertsIn } from "./rendered";
import { isDark } from "./schemes";
import { definitionsOf, footnotesKept, proseOf, wordsOf } from "./translation";
import UnshownImage from "./UnshownImage";

/**
 * What shows in place of a leaf block: given the leaf and a function that gives it as Markdown
 * renders it.
 */
export type ShowLeaf = (leaf: Leaf, rendered: () => JSX.Element) => JSX.Element;

/**
 * What shows in place of an item of a list: given where it starts in the text, its line and its
 * column, each counted from 1, and a function that gives it as Markdown renders it, as `<li>`.
 */
export type ShowItem = (
  start: { line: number; column: number },
  rendered: () => JSX.Element,
) => JSX.Element;

/**
 * What shows in a table's cell in place of its content: given the cell, by the line of the text that
 * its row comes from, counted from 1, its column, counted from 1, and the plain text of its column's
 * header and its own, and a function that gives its content as Markdown renders it.
 */
export type ShowCell = (
  cell: { line: number; column: number; header: string; text: string },
  rendered: () => JSX.Element,
) => JSX.Element;

/**
 * What shows in place of an image of the repository: given the path of its file, from the
 * repository's top, its alt text, its title, and the width and height that the text gives it, or
 * undefined where it has none.
 */
export type ShowImage = (image: {
  path: string;
  alt: string;
  title: string | undefined;
  width: string | undefined;
  height: string | undefined;
}) => JSX.Element;

/**
 * Gives, tracked, the translation of a block of prose, given the Markdown of its words as
 * proseOf() of translation.ts gives it, or undefined where the block shows as written.
 */
type Translated = (source: string) => string | undefined;

/**
 * How the prose of a text shows: given the text of each of its paragraphs and headings as it reads,
 * in their order down the text, the translation of each block, as Translated gives it, or undefined
 * where the text shows as written.
 */
export type Translating = (prose: string[]) => Translated | undefined;

/**
 * Where a link to a file of the repository leads: `href`, the page's address that shows the file
 * at `path`, from the repository's top, as a link opened in a tab of its own goes there, and
 * `open`, which shows it in this page, at its heading `fragment` where the link names one.
 */
export type FileLinks = {
  href: (path: string) => string;
  open: (path: string, fragment: string | undefined) => void;
};

type How = {
  leaf?: ShowLeaf;
  item?: ShowItem;
  cell?: ShowCell;
  image?: ShowImage;
  files?: FileLinks;
  translated?: Translated;
  prose: Map<Leaf, string>;
  look: Look;
  path: string;
  marks: Map<string, Mark>;
  labels: Labels;
  definitions: string;
};

// The elements whose text runs between blocks only as space, which shows nothing there.
const SPACED = new Set(["table", "thead", "tbody", "tfoot", "tr", "ul", "ol", "picture"]);

// No class of the text's own, as prose.ts gives each element its look, and no mark of rendered.ts.
function attributesOf(element: Element): Record<string, string> {
  const attributes: Record<string, string> = {};
  for (const [key, value] of Object.entries(element.properties)) {
    if (key === "className" || key === "dataSpot" || value === null || value === undefined)
      continue;
    if (value === false) continue;
    const info = find(html, key);
    attributes[info.attribute] =
      value === true
        ? ""
        : Array.isArray(value)
          ? value.join(info.commaSeparated ? ", " : " ")
          : String(value);
  }
  return attributes;
}

// The classes that `element` came with, which sanitizing kept, as GitHub's schema keeps a few.
function classesOf(element: Element): string[] {
  const value = element.properties.className;
  return Array.isArray(value) ? value.map(String) : [];
}

// The kind of `element` that prose.ts gives the look of: its tag name, or a name for one kind of it.
function kindOf(element: Element): string {
  const classes = classesOf(element);
  if (element.tagName === "li" && classes.includes("task-list-item")) return "li.task";
  if (element.tagName === "input") return "input.task";
  if (element.tagName === "h2" && classes.includes("sr-only")) return "h2.hidden";
  return element.tagName;
}

function all(nodes: ElementContent[], how: How, spaced: boolean): JSX.Element {
  return nodes.map((node) => {
    if (node.type === "text") return spaced && node.value.trim() === "" ? undefined : node.value;
    if (node.type === "element") return one(node, how);
    return undefined;
  });
}

function plain(element: Element, how: How, children: JSX.Element, kind?: string): JSX.Element {
  const Tag = dynamic(() => element.tagName);
  return (
    <Tag {...attributesOf(element)} class={classOf(kind ?? kindOf(element), how.look) || undefined}>
      {children}
    </Tag>
  );
}

// A code block, where the caller doesn't show it its own way.
function codeOf(code: Code): JSX.Element {
  const drawing = drawingOf(code);
  if (drawing === "diagram") return <Diagram source={code.value} label={t("markdown.diagram")} />;
  if (drawing === "formula") return <Formula tex={code.value} block />;
  return (
    <>
      <Unrendered code={code} />
      <CodeBlock>{code.value}</CodeBlock>
    </>
  );
}

/**
 * Shows, above a code block that GitHub draws as a picture but the page can't, such as a GeoJSON
 * map, that the page shows its source, or nothing for any other block.
 */
export function Unrendered(props: { code: Code }) {
  return (
    <Show when={unrenderedOf(props.code)}>
      {(name) => <p class="mb-1 text-small text-ink-muted">{t("markdown.unrendered", name())}</p>}
    </Show>
  );
}

/** The prose of a text: the Markdown of the words of each block of it, and its text as it reads. */
type Prose = { sources: Map<Leaf, string>; texts: string[] };

// Read before the emoji of each shortcode go in, so that a block goes to be translated as written,
// whether the emoji have come or not.
function proseIn(tree: Root): Prose {
  const sources = new Map<Leaf, string>();
  const texts: string[] = [];
  for (const leaf of leavesIn(tree)) {
    const source = proseOf(leaf);
    if (source === undefined) continue;
    sources.set(leaf, source);
    texts.push(toString(leaf));
  }
  return { sources, texts };
}

// Puts in `tree`, read from `text`, the emoji of each shortcode, once emojiOf() of emoji.ts has
// them.
function putEmojiOf(text: string, tree: Root): void {
  const emoji = emojiOf(text);
  if (emoji !== undefined) putEmoji(tree, emoji);
}

// The words of a paragraph or a heading in `translation`, each footnote mark as `written`, its
// words as written, marks the footnote.
function translatedIn(translation: string, written: ElementContent[], how: How): JSX.Element {
  const tree = wordsOf(translation, how.definitions);
  putEmojiOf(translation, tree);
  const words = renderedOf(tree, translation, how.labels);
  const paragraph = words.tree.children.find((child) => child.type === "element");
  const said =
    paragraph?.children ?? /* istanbul ignore next -- wordsOf() gives a paragraph first */ [];
  return all(footnotesKept(said, written), { ...how, marks: words.marks }, false);
}

// The words of `leaf`, rendered as `element`: in the translation that `how` gives, once it has
// come, for a block of prose, or as written; after the box of a task, which stays, where the block
// starts an item of a task list.
function wordsIn(element: Element, leaf: Leaf, how: How): JSX.Element {
  const translated = how.translated;
  const source = how.prose.get(leaf);
  if (translated === undefined || source === undefined) return all(element.children, how, false);
  const [first] = element.children;
  const boxed = first?.type === "element" && first.tagName === "input";
  // The space after the box goes with the words, as text beside text of another insert would join
  // it into one node that the words can't take back.
  const box = boxed ? element.children.slice(0, 1) : [];
  const written = boxed ? element.children.slice(1) : element.children;
  const space = boxed ? " " : "";
  const words = () => {
    const translation = translated(source);
    return translation === undefined
      ? all(written, how, false)
      : [space, translatedIn(translation, written, how)];
  };
  return (
    <>
      {all(box, how, false)}
      {words()}
    </>
  );
}

function leafOf(element: Element, what: Extract<Mark, { kind: "leaf" }>, how: How): JSX.Element {
  const leaf = what.leaf;
  const show = (rendered: () => JSX.Element) =>
    how.leaf === undefined ? rendered() : how.leaf(leaf, rendered);
  if (leaf.type === "code" || leaf.type === "math") {
    const rendered = () =>
      leaf.type === "code" ? codeOf(leaf) : <Formula tex={leaf.value} block />;
    return <div class={classOf("pre", how.look)}>{show(rendered)}</div>;
  }
  if (leaf.type === "yaml") {
    const rendered = () =>
      element.tagName === "table" ? (
        plain(element, how, all(element.children, how, true))
      ) : (
        <CodeBlock>{leaf.value}</CodeBlock>
      );
    return <div class={classOf("table.frame", how.look)}>{show(rendered)}</div>;
  }
  // An element that stays with its parent, such as `<summary>`, holds what the caller shows.
  if (what.inside)
    return plain(
      element,
      how,
      show(() => all(element.children, how, false)),
    );
  const kind = what.tight ? "p.tight" : undefined;
  return show(() => plain(element, how, wordsIn(element, leaf, how), kind));
}

function cellOf(element: Element, what: Extract<Mark, { kind: "cell" }>, how: How): JSX.Element {
  const rendered = () => (
    <div class={classOf("td.content", how.look)}>{all(element.children, how, false)}</div>
  );
  const { kind: _, ...cell } = what;
  const shown = how.cell === undefined ? rendered() : how.cell(cell, rendered);
  return plain(element, how, shown, `${element.tagName}.cell`);
}

// A link: to another site, in a tab of its own; to a heading of the text, or to a file of the
// repository, followed by the text's own handler of a press, as that knows where it lies.
function linkOf(element: Element, how: How): JSX.Element {
  const href = typeof element.properties.href === "string" ? element.properties.href : undefined;
  const target = href === undefined ? undefined : targetOf(href, how.path);
  const children = all(element.children, how, false);
  const attributes = attributesOf(element);
  const look = classOf("a", how.look);
  if (target?.kind === "site") {
    return (
      <a {...attributes} class={look} target="_blank" rel="noreferrer">
        {children}
      </a>
    );
  }
  if (target?.kind === "file" && how.files !== undefined) {
    return (
      <a {...attributes} class={look} href={how.files.href(target.path)} data-link={href}>
        {children}
      </a>
    );
  }
  if (target?.kind === "heading") {
    return (
      <a {...attributes} class={look} href={href} data-link={href}>
        {children}
      </a>
    );
  }
  return children;
}

// `source` is the address that a picture's source names, where it has one.
function imageOf(element: Element, how: How, source?: string): JSX.Element {
  const { src, alt, title, width, height } = attributesOf(element);
  const url = source ?? src;
  const text = alt ?? "";
  if (url === undefined || url === "") return <UnshownImage alt={text} why={t("image.unsafe")} />;
  const path = repositoryPathOf(url, how.path);
  if (path === undefined) {
    return <RemoteImage url={url} alt={text} title={title} width={width} height={height} />;
  }
  if (how.image === undefined) return <UnshownImage alt={text} why={t("image.nowhere")} />;
  return how.image({ path, alt: text, title, width, height });
}

// Whether `media`, a source's media query, holds for the page as it shows, a scheme of the page's
// taken in place of the system's, as GitHub takes its own.
function holds(media: string): boolean {
  const scheme = /prefers-color-scheme:\s*(dark|light)/i.exec(media)?.[1];
  if (scheme !== undefined) return (scheme.toLowerCase() === "dark") === isDark();
  return matchMedia(media).matches;
}

// A picture: its image at the address of its first source whose media holds, or its own.
function pictureOf(element: Element, how: How): JSX.Element {
  const children = element.children.filter((child) => child.type === "element");
  const image = children.find((child) => child.tagName === "img");
  if (image === undefined) return undefined;
  // Chosen again as the scheme changes.
  const chosen = () => {
    const source = children.find((child) => {
      const { media, srcset } = attributesOf(child);
      return (
        child.tagName === "source" && srcset !== undefined && (media === undefined || holds(media))
      );
    });
    const first = attributesOf(source ?? image)
      .srcset?.split(",")[0]
      ?.trim()
      .split(/\s+/)[0];
    return imageOf(image, how, first);
  };
  return <>{chosen()}</>;
}

function one(element: Element, how: How): JSX.Element {
  const key = element.properties.dataSpot;
  const what = typeof key === "string" ? how.marks.get(key) : undefined;
  switch (what?.kind) {
    case "leaf":
      return leafOf(element, what, how);
    case "item": {
      const rendered = () => plain(element, how, all(element.children, how, false));
      return how.item === undefined ? rendered() : how.item(what.start, rendered);
    }
    case "cell":
      return cellOf(element, what, how);
    case "formula":
      return <Formula tex={what.tex} block={false} />;
    case "alert":
      return (
        <div class={classOf("alert", how.look)}>
          <Alert kind={what.alert}>
            <div class={classOf("alert.body", how.look)}>{all(element.children, how, false)}</div>
          </Alert>
        </div>
      );
    default:
      break;
  }
  switch (element.tagName) {
    case "input":
      return (
        <input
          type="checkbox"
          class={classOf("input.task", how.look)}
          checked={element.properties.checked === true}
          disabled
        />
      );
    case "a":
      return linkOf(element, how);
    case "img":
      return imageOf(element, how);
    case "picture":
      return pictureOf(element, how);
    case "table":
      return (
        <div class={classOf("table.frame", how.look)}>
          {plain(element, how, all(element.children, how, true))}
        </div>
      );
    default:
      return plain(element, how, all(element.children, how, SPACED.has(element.tagName)));
  }
}

/**
 * Shows `text`, Markdown as GitHub reads it, rendered as GitHub renders it, in the look `look`,
 * compact where it's not given, as prose.ts gives it. A path in it starts from the folder of the
 * file at `path`, or from the repository's top where it's not given. Where `leaf`, `item`, or `cell`
 * is given, each leaf block, each item of a list, or each table cell's content shows as it gives it,
 * a leaf's `position` naming the lines of `text` it comes from, counted from 1. Each image of the
 * repository shows as `image` gives it, or as its alt text with why where it isn't given. A link to
 * a heading of the text scrolls to it, and one to a file of the repository leads where `files` says,
 * or shows as its text where it isn't given. Where `translating` is given, the words of each
 * paragraph and heading show in the translation that it gives for the text's prose, once that has
 * come.
 */
export default function Markdown(props: {
  text: string;
  look?: Look;
  path?: string;
  leaf?: ShowLeaf;
  item?: ShowItem;
  cell?: ShowCell;
  image?: ShowImage;
  files?: FileLinks;
  translating?: Translating;
}) {
  const labels = (): Labels => ({
    footnotes: t("markdown.footnotes"),
    backToReference: (reference, again) => t("markdown.backToReference", reference, again ?? 0),
    readYaml: yamlReaderOf(props.text),
  });
  const rendered = createMemo((): Rendered & { definitions: string; prose?: Prose } => {
    const tree = treeOf(props.text);
    const definitions = definitionsOf(tree);
    takeAlertsIn(tree);
    const prose = props.translating === undefined ? undefined : proseIn(tree);
    putEmojiOf(props.text, tree);
    return { ...renderedOf(tree, props.text, labels()), definitions, prose };
  });
  const look = () => props.look ?? "compact";
  let root: HTMLDivElement | undefined;
  // A press on a link to a heading or a file, which the router of the page would take otherwise.
  const follow = (event: MouseEvent) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    const link = (event.target as globalThis.Element | null)?.closest("a[data-link]");
    const href = link?.getAttribute("data-link");
    if (href === null || href === undefined || root === undefined) return;
    event.preventDefault();
    event.stopPropagation();
    const target = targetOf(href, props.path ?? "");
    if (target?.kind === "heading") {
      namedIn(root, target.fragment)?.scrollIntoView({ block: "start" });
    } else if (target?.kind === "file") {
      props.files?.open(target.path, target.fragment);
    }
  };
  return (
    <div
      ref={(element) => {
        root = element;
        element.addEventListener("click", follow);
      }}
      class={classOf("root", look())}
    >
      {(() => {
        const now = rendered();
        return all(
          (now.tree as HastRoot).children as ElementContent[],
          {
            leaf: props.leaf,
            item: props.item,
            cell: props.cell,
            image: props.image,
            files: props.files,
            translated: now.prose === undefined ? undefined : props.translating?.(now.prose.texts),
            prose: now.prose?.sources ?? new Map(),
            look: look(),
            path: props.path ?? "",
            marks: now.marks,
            labels: labels(),
            definitions: now.definitions,
          },
          false,
        );
      })()}
    </div>
  );
}
