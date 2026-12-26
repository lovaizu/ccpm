// Which text that the frame of an HTML file draws goes to be translated as one block, and how its
// translation takes its place: the words of each block element, with the inline elements that
// they hold, such as links and bold words, as a Markdown paragraph holds its marks, so that a
// sentence goes whole and keeps its links. The elements and the texts stay the file's own, so that
// a pick still finds their marks, and the file's script what it listens to or writes in. picker.ts
// runs it in the frame.
import { MARK } from "./marks";

/** `text` is a text that blockTextsIn() gave, which `translation` takes the place of. */
export type Translated = { text: string; translation: string };

// What a text leaves out, and its words stop at: what no reader reads as prose, such as a script,
// and what shows something other than words, such as a canvas. A line break parts a text in two, so
// that no break rests on the model's copying it.
const APART =
  "audio, br, canvas, embed, head, iframe, img, input, math, noscript, object, pre, script, select, style, svg, template, textarea, video";

const LETTER = /\p{L}/u;

// As the browser lays them out, not by their names, as a file's styles make a link a card or a
// row's spans its cells.
function isInline(element: Element): boolean {
  return !element.matches(APART) && getComputedStyle(element).display === "inline";
}

// One for each parent, as a translation may put a parent's nodes in another order, which
// putWritten() turns back.
type Place = { written: ChildNode[]; shown: ChildNode[] };

type Put = { places: Place[]; words: Map<Text, { written: string; shown: string }> };

let puts: Put[] = [];

// A text that the file's script wrote in since is no longer the translation's, and so goes to be
// translated.
function shownNodes(): Set<Node> {
  const elements = puts.flatMap(({ places }) =>
    places.flatMap(({ shown }) => shown.filter((node) => node instanceof Element)),
  );
  const words = new Map(puts.flatMap((put) => [...put.words]));
  const texts = [...words].filter(([text, { shown }]) => text.data === shown);
  return new Set<Node>([...elements, ...texts.map(([text]) => text)]);
}

type Block = { nodes: ChildNode[]; html: string; headingLevel: number | undefined };

function holdsLetter(node: Node): boolean {
  return (node instanceof Element || node instanceof Text) && LETTER.test(node.textContent);
}

function htmlOf(nodes: readonly Node[]): string {
  const copy = document.createElement("template");
  copy.content.append(...nodes.map((node) => node.cloneNode(true)));
  // A block goes to be translated again only where its own words change, not where a line moved
  // above it.
  for (const element of copy.content.querySelectorAll(`[${MARK}]`)) element.removeAttribute(MARK);
  return copy.innerHTML;
}

type Alike = { passes: boolean; nodes: ChildNode[] };

function neighborsAlike(nodes: Iterable<ChildNode>, test: (node: Node) => boolean): Alike[] {
  const groups: Alike[] = [];
  for (const node of nodes) {
    const passes = test(node);
    const last = groups.at(-1);
    if (last?.passes === passes) last.nodes.push(node);
    else groups.push({ passes, nodes: [node] });
  }
  return groups;
}

function headingLevelOf(element: Element): number | undefined {
  const level = /^H([1-6])$/.exec(element.tagName)?.[1];
  return level === undefined ? undefined : Number(level);
}

function blocksIn(root: Node): Block[] {
  const translated = shownNodes();
  const isInText = (node: Node): boolean => {
    if (translated.has(node)) return false;
    if (!(node instanceof Element)) return node instanceof CharacterData;
    return isInline(node) && [...node.children].every(isInText);
  };
  const blocksUnder = (parent: Node, headingLevel?: number): Block[] =>
    neighborsAlike(parent.childNodes, isInText).flatMap(({ passes: areText, nodes }) => {
      if (areText)
        return nodes.some(holdsLetter) ? [{ nodes, html: htmlOf(nodes), headingLevel }] : [];
      return nodes.flatMap((node) =>
        node instanceof Element && !node.matches(APART)
          ? blocksUnder(node, headingLevelOf(node) ?? headingLevel)
          : [],
      );
    });
  return blocksUnder(root);
}

const elementsIn = (nodes: readonly Node[]) => nodes.filter((node) => node instanceof Element);
const textsIn = (nodes: readonly Node[]) => nodes.filter((node) => node instanceof Text);

const tagOf = (element: Element) => htmlOf([element.cloneNode(false)]);

// The surest sign goes first, as a translation may put the elements in another order, and may
// translate an attribute, such as a title. A figure tells which of two like elements it stands in.
const SAME: ((one: Element, other: Element) => boolean)[] = [
  (one, other) => htmlOf([one]) === htmlOf([other]),
  (one, other) => tagOf(one) === tagOf(other),
  (one, other) => one.tagName === other.tagName,
];

function ownByMade(own: Element[], made: Element[]): Map<Element, Element> | undefined {
  const pairs = new Map<Element, Element>();
  const left = new Set(own);
  for (const isSame of SAME) {
    for (const each of made.filter((element) => !pairs.has(element))) {
      const match = [...left].find((element) => isSame(element, each));
      if (match === undefined) continue;
      pairs.set(each, match);
      left.delete(match);
    }
  }
  return left.size === 0 && pairs.size === made.length ? pairs : undefined;
}

function ownNodesFor(
  made: ChildNode[],
  written: ChildNode[],
  pairs: Map<Element, Element>,
): { shown: ChildNode[]; words: Put["words"] } {
  const words: Put["words"] = new Map();
  const left = textsIn(written);
  const show = (text: Text, shown: string): Text => {
    words.set(text, { written: text.data, shown });
    return text;
  };
  const shown = made.flatMap((node): ChildNode[] => {
    if (node instanceof Text) return [show(left.shift() ?? new Text(), node.data)];
    const own = node instanceof Element ? pairs.get(node) : undefined;
    return own === undefined ? [] : [own];
  });
  // They stay in the frame, empty, as the file's script may hold them.
  for (const text of left) show(text, "");
  const rest = written.filter((node) => !shown.includes(node));
  return { shown: [...shown, ...rest], words };
}

// A translation that leaves out an element, or names another, has no place for what the file's
// script does there, so its block stays as written.
function putOf(written: ChildNode[], made: ChildNode[]): Put | undefined {
  const pairs = ownByMade(elementsIn(written), elementsIn(made));
  if (pairs === undefined) return undefined;
  const within = [...pairs].map(([each, own]) => putOf([...own.childNodes], [...each.childNodes]));
  const fitted = within.filter((put) => put !== undefined);
  if (fitted.length < within.length) return undefined;
  const { shown, words } = ownNodesFor(made, written, pairs);
  return {
    places: [{ written, shown }, ...fitted.flatMap(({ places }) => places)],
    words: new Map([...words, ...fitted.flatMap((put) => [...put.words])]),
  };
}

// What the file's script took out of its place since stays out. A node already where it goes isn't
// moved, as the browser would take the focus from it.
function swap(from: readonly ChildNode[], to: readonly ChildNode[]): void {
  let at = from.find((node) => node.parentNode !== null) ?? null;
  const parent = at?.parentNode;
  if (!parent) return;
  const staying = to.filter((node) => node.parentNode === parent || !from.includes(node));
  for (const node of staying) {
    if (node === at) at = at.nextSibling;
    else parent.insertBefore(node, at);
  }
  for (const node of from) if (!to.includes(node)) node.remove();
}

// A translation spreads a sentence over the texts beside each other in its own way, so a text that
// the file's script wrote in no longer reads with the others.
function isBroken({ places, words }: Put): boolean {
  return places.some(
    ({ written }) =>
      written.length > 1 && textsIn(written).some((text) => text.data !== words.get(text)?.shown),
  );
}

// The spaces at the block's ends stay, as they part it from what stands beside it, such as a button.
function nodesMade(html: string, text: string, translation: string): ChildNode[] {
  const made = document.createElement("template");
  made.innerHTML = html.replace(text, () => translation);
  return [...made.content.childNodes];
}

// A model now and then gives Markdown for HTML.
function withTagsForMarks(translation: string): string {
  return translation
    .replace(/`([^`]+)`/g, (_, code: string) => `<code>${code.replaceAll("<", "&lt;")}</code>`)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\[([^\]]+)\]\(([^()\s]+)\)/g, '<a href="$2">$1</a>');
}

// Claude Haiku may give a heading back in its tag, which the block's text doesn't hold.
function withoutHeadingTag(translation: string, headingLevel: number | undefined): string {
  if (headingLevel === undefined) return translation;
  const tag = `h${headingLevel}`;
  return translation.replace(new RegExp(`^\\s*<${tag}>(.*)</${tag}>\\s*$`, "s"), "$1");
}

/** Each `text` is a block's content as HTML, in the order the document holds them. */
export function blockTextsIn(root: Node): { text: string; headingLevel?: number }[] {
  return blocksIn(root).map(({ html, headingLevel }) => ({
    text: html.trim(),
    ...(headingLevel !== undefined && { headingLevel }),
  }));
}

/** Each block keeps what it showed as written, for putWritten() to put back. */
export function putTranslations(root: Node, translations: readonly Translated[]): void {
  if (puts.some(isBroken)) putWritten();
  const byText = new Map(translations.map(({ text, translation }) => [text, translation]));
  for (const { nodes, html, headingLevel } of blocksIn(root)) {
    const text = html.trim();
    const translation = withoutHeadingTag(byText.get(text) ?? "", headingLevel);
    if (translation === "") continue;
    const putAs = (words: string) => putOf(nodes, nodesMade(html, text, words));
    // The marks may be the text's own words, so they're read as tags only where the tags don't fit.
    const put = putAs(translation) ?? putAs(withTagsForMarks(translation));
    if (put === undefined) continue;
    for (const { written, shown } of put.places) swap(written, shown);
    for (const [each, { shown }] of put.words) each.data = shown;
    puts.push(put);
  }
}

// The last put goes first, as it may stand on a text that one before it shows.
export function putWritten(): void {
  for (const { places, words } of puts.toReversed()) {
    for (const [text, { written, shown }] of words) if (text.data === shown) text.data = written;
    for (const { written, shown } of places) swap(shown, written);
  }
  puts = [];
}
