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
import { drawingOf, type Leaf, treeOf, unrenderedOf } from "./leaves";
import { namedIn, repositoryPathOf, targetOf } from "./links";
import { classOf, type Look } from "./prose";
import RemoteImage from "./RemoteImage";
import { type Labels, type Mark, type Rendered, renderedOf, takeAlertsIn } from "./rendered";
import { isDark } from "./schemes";
import {
  type Block,
  blocksIn,
  cellWordsOf,
  definitionsOf,
  footnotesKept,
  proseOf,
  wordsOf,
} from "./translation";
import UnshownImage from "./UnshownImage";

export type ShowLeaf = (leaf: Leaf, rendered: () => JSX.Element) => JSX.Element;

export type ShowItem = (
  startFrom1: { line: number; column: number },
  rendered: () => JSX.Element,
) => JSX.Element;

export type ShowCell = (
  cell: { lineFrom1: number; columnFrom1: number; header: string; text: string },
  rendered: () => JSX.Element,
) => JSX.Element;

export type ShowImage = (image: {
  path: string;
  alt: string;
  title: string | undefined;
  width: string | undefined;
  height: string | undefined;
}) => JSX.Element;

type Translated = (source: string) => string | undefined;

export type Translating = (prose: string[]) => Translated | undefined;

/** `href` is for a link opened in a tab of its own. */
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
  prose: Map<Block, string>;
  look: Look;
  path: string;
  marks: Map<string, Mark>;
  labels: Labels;
  definitions: string;
};

// The elements whose text runs between blocks only as space, which shows nothing there.
const SPACED = new Set(["table", "thead", "tbody", "tfoot", "tr", "ul", "ol", "picture"]);

function attributeOf(
  value: NonNullable<Element["properties"][string]>,
  isCommaSeparated: boolean,
): string {
  if (value === true) return "";
  return Array.isArray(value) ? value.join(isCommaSeparated ? ", " : " ") : String(value);
}

// No class of the text's own, as prose.ts gives each element its look, and no mark of rendered.ts.
function attributesOf(element: Element): Record<string, string> {
  const attributes: Record<string, string> = {};
  for (const [key, value] of Object.entries(element.properties)) {
    if (key === "className" || key === "dataSpot") continue;
    if (value === null || value === undefined || value === false) continue;
    const info = find(html, key);
    attributes[info.attribute] = attributeOf(value, info.commaSeparated);
  }
  return attributes;
}

// Sanitizing keeps a few classes, as GitHub's schema does.
function classesOf(element: Element): string[] {
  const value = element.properties.className;
  return Array.isArray(value) ? value.map(String) : [];
}

function kindOf(element: Element): string {
  const classes = classesOf(element);
  if (element.tagName === "li" && classes.includes("task-list-item")) return "li.task";
  if (element.tagName === "input") return "input.task";
  if (element.tagName === "h2" && classes.includes("sr-only")) return "h2.hidden";
  return element.tagName;
}

function shownNodes(nodes: ElementContent[], how: How, spaced: boolean): JSX.Element {
  return nodes.map((node) => {
    if (node.type === "text") return spaced && node.value.trim() === "" ? undefined : node.value;
    if (node.type === "element") return shownElement(node, how);
    return undefined;
  });
}

function plainElement(
  element: Element,
  how: How,
  children: JSX.Element,
  kind?: string,
): JSX.Element {
  const Tag = dynamic(() => element.tagName);
  return (
    <Tag {...attributesOf(element)} class={classOf(kind ?? kindOf(element), how.look) || undefined}>
      {children}
    </Tag>
  );
}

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

export function Unrendered(props: { code: Code }) {
  return (
    <Show when={unrenderedOf(props.code)}>
      {(name) => <p class="mb-1 text-small text-ink-muted">{t("markdown.unrendered", name())}</p>}
    </Show>
  );
}

type Prose = { sources: Map<Block, string>; texts: string[] };

// Read before the emoji of each shortcode go in, so that a block goes to be translated as written,
// whether the emoji have come or not.
function proseIn(tree: Root): Prose {
  const sources = new Map<Block, string>();
  const texts: string[] = [];
  for (const block of blocksIn(tree)) {
    const source = proseOf(block);
    if (source === undefined) continue;
    sources.set(block, source);
    texts.push(toString(block));
  }
  return { sources, texts };
}

function putEmojiOf(text: string, tree: Root): void {
  const emoji = emojiOf(text);
  if (emoji !== undefined) putEmoji(tree, emoji);
}

function firstIn(node: HastRoot | Element, tagName: string): Element | undefined {
  for (const child of node.children) {
    if (child.type !== "element") continue;
    const found = child.tagName === tagName ? child : firstIn(child, tagName);
    if (found !== undefined) return found;
  }
  return undefined;
}

function translatedIn(
  translation: string,
  written: ElementContent[],
  how: How,
  within: "paragraph" | "cell",
): JSX.Element {
  const readWords = within === "cell" ? cellWordsOf : wordsOf;
  const tree = readWords(translation, how.definitions);
  putEmojiOf(translation, tree);
  const words = renderedOf(tree, translation, how.labels);
  const holder = firstIn(words.tree, within === "cell" ? "th" : "p");
  const said =
    holder?.children ?? /* istanbul ignore next -- readWords() gives its holder first */ [];
  return shownNodes(footnotesKept(said, written), { ...how, marks: words.marks }, false);
}

function wordsIn(element: Element, leaf: Leaf, how: How): JSX.Element {
  const translated = how.translated;
  const source = how.prose.get(leaf);
  if (translated === undefined || source === undefined)
    return shownNodes(element.children, how, false);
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
      ? shownNodes(written, how, false)
      : [space, translatedIn(translation, written, how, "paragraph")];
  };
  return (
    <>
      {shownNodes(box, how, false)}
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
        plainElement(element, how, shownNodes(element.children, how, true))
      ) : (
        <CodeBlock>{leaf.value}</CodeBlock>
      );
    return <div class={classOf("table.frame", how.look)}>{show(rendered)}</div>;
  }
  // An element that stays with its parent, such as `<summary>`, holds what the caller shows.
  if (what.inside)
    return plainElement(
      element,
      how,
      show(() => shownNodes(element.children, how, false)),
    );
  const kind = what.tight ? "p.tight" : undefined;
  return show(() => plainElement(element, how, wordsIn(element, leaf, how), kind));
}

function cellOf(element: Element, what: Extract<Mark, { kind: "cell" }>, how: How): JSX.Element {
  const { kind: _, cell, ...place } = what;
  const source = how.prose.get(cell);
  const words = () => {
    const translation = source === undefined ? undefined : how.translated?.(source);
    return translation === undefined
      ? shownNodes(element.children, how, false)
      : translatedIn(translation, element.children, how, "cell");
  };
  const rendered = () => <div class={classOf("td.content", how.look)}>{words()}</div>;
  const shown = how.cell === undefined ? rendered() : how.cell(place, rendered);
  return plainElement(element, how, shown, `${element.tagName}.cell`);
}

// A link to a heading of the text or to a file of the repository is followed by the text's own
// handler of a press, as that knows where it lies.
function linkOf(element: Element, how: How): JSX.Element {
  const href = typeof element.properties.href === "string" ? element.properties.href : undefined;
  const target = href === undefined ? undefined : targetOf(href, how.path);
  const children = shownNodes(element.children, how, false);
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

// A scheme of the page's is taken in place of the system's, as GitHub takes its own.
function holds(media: string): boolean {
  const scheme = /prefers-color-scheme:\s*(dark|light)/i.exec(media)?.[1];
  if (scheme !== undefined) return (scheme.toLowerCase() === "dark") === isDark();
  return matchMedia(media).matches;
}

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

function shownElement(element: Element, how: How): JSX.Element {
  const key = element.properties.dataSpot;
  const what = typeof key === "string" ? how.marks.get(key) : undefined;
  switch (what?.kind) {
    case "leaf":
      return leafOf(element, what, how);
    case "item": {
      const rendered = () => plainElement(element, how, shownNodes(element.children, how, false));
      return how.item === undefined ? rendered() : how.item(what.startFrom1, rendered);
    }
    case "cell":
      return cellOf(element, what, how);
    case "formula":
      return <Formula tex={what.tex} block={false} />;
    case "change":
      return plainElement(
        element,
        how,
        shownNodes(element.children, how, false),
        `${element.tagName}.change${what.apart ? ".apart" : ""}`,
      );
    case "alert":
      return (
        <div class={classOf("alert", how.look)}>
          <Alert kind={what.alert}>
            <div class={classOf("alert.body", how.look)}>
              {shownNodes(element.children, how, false)}
            </div>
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
          {plainElement(element, how, shownNodes(element.children, how, true))}
        </div>
      );
    default:
      return plainElement(
        element,
        how,
        shownNodes(element.children, how, SPACED.has(element.tagName)),
      );
  }
}

export default function Markdown(props: {
  text: string;
  look?: Look;
  /** The file whose folder relative links and images start from. */
  path?: string;
  leaf?: ShowLeaf;
  item?: ShowItem;
  cell?: ShowCell;
  image?: ShowImage;
  files?: FileLinks;
  translating?: Translating;
  /** So that the caller marks what the tree's blocks hold, such as the words a diff changed. */
  marking?: (tree: Root) => void;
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
    props.marking?.(tree);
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
    const pressed = event.target;
    const link = pressed instanceof globalThis.Element ? pressed.closest("a[data-link]") : null;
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
        return shownNodes(
          now.tree.children.filter((child) => child.type !== "doctype"),
          {
            leaf: props.leaf,
            item: props.item,
            cell: props.cell,
            image: props.image,
            files: props.files,
            translated: now.prose === undefined ? undefined : props.translating?.(now.prose.texts),
            prose: now.prose?.sources ?? new Map<Block, string>(),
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
