import { MARK, type Translated } from "../contract/picker";

const NOT_PROSE_OR_LINE_BREAK =
  "audio, br, canvas, embed, head, iframe, img, input, math, noscript, object, pre, script, select, style, svg, template, textarea, video";

const LETTER = /\p{L}/u;

function isLaidOutInline(element: Element): boolean {
  return (
    !element.matches(NOT_PROSE_OR_LINE_BREAK) && getComputedStyle(element).display === "inline"
  );
}

type PlacePerParent = { written: ChildNode[]; shown: ChildNode[] };

type Put = { places: PlacePerParent[]; words: Map<Text, { written: string; shown: string }> };

let puts: Put[] = [];

function nodesStillTranslated(): Set<Node> {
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
  const translated = nodesStillTranslated();
  const isInText = (node: Node): boolean => {
    if (translated.has(node)) return false;
    if (!(node instanceof Element)) return node instanceof CharacterData;
    return isLaidOutInline(node) && [...node.children].every(isInText);
  };
  const blocksUnder = (parent: Node, headingLevel?: number): Block[] =>
    neighborsAlike(parent.childNodes, isInText).flatMap(({ passes: areText, nodes }) => {
      if (areText)
        return nodes.some(holdsLetter) ? [{ nodes, html: htmlOf(nodes), headingLevel }] : [];
      return nodes.flatMap((node) =>
        node instanceof Element && !node.matches(NOT_PROSE_OR_LINE_BREAK)
          ? blocksUnder(node, headingLevelOf(node) ?? headingLevel)
          : [],
      );
    });
  return blocksUnder(root);
}

const elementsIn = (nodes: readonly Node[]) => nodes.filter((node) => node instanceof Element);
const textsIn = (nodes: readonly Node[]) => nodes.filter((node) => node instanceof Text);

const tagOf = (element: Element) => htmlOf([element.cloneNode(false)]);

const SAMENESS_SUREST_FIRST: ((one: Element, other: Element) => boolean)[] = [
  (one, other) => htmlOf([one]) === htmlOf([other]),
  (one, other) => tagOf(one) === tagOf(other),
  (one, other) => one.tagName === other.tagName,
];

function ownByMade(own: Element[], made: Element[]): Map<Element, Element> | undefined {
  const pairs = new Map<Element, Element>();
  const left = new Set(own);
  for (const isSame of SAMENESS_SUREST_FIRST) {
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
  for (const text of left) show(text, "");
  const rest = written.filter((node) => !shown.includes(node));
  return { shown: [...shown, ...rest], words };
}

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

function isBroken({ places, words }: Put): boolean {
  return places.some(
    ({ written }) =>
      written.length > 1 && textsIn(written).some((text) => text.data !== words.get(text)?.shown),
  );
}

function nodesMade(html: string, text: string, translation: string): ChildNode[] {
  const made = document.createElement("template");
  made.innerHTML = html.replace(text, () => translation);
  return [...made.content.childNodes];
}

function withTagsForMarks(translation: string): string {
  return translation
    .replace(/`([^`]+)`/g, (_, code: string) => `<code>${code.replaceAll("<", "&lt;")}</code>`)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\[([^\]]+)\]\(([^()\s]+)\)/g, '<a href="$2">$1</a>');
}

function withoutHeadingTag(translation: string, headingLevel: number | undefined): string {
  if (headingLevel === undefined) return translation;
  const tag = `h${headingLevel}`;
  return translation.replace(new RegExp(`^\\s*<${tag}>(.*)</${tag}>\\s*$`, "s"), "$1");
}

export function blockTextsIn(root: Node): { text: string; headingLevel?: number }[] {
  return blocksIn(root).map(({ html, headingLevel }) => ({
    text: html.trim(),
    ...(headingLevel !== undefined && { headingLevel }),
  }));
}

export function putTranslations(root: Node, translations: readonly Translated[]): void {
  if (puts.some(isBroken)) putWritten();
  const byText = new Map(translations.map(({ text, translation }) => [text, translation]));
  for (const { nodes, html, headingLevel } of blocksIn(root)) {
    const text = html.trim();
    const translation = withoutHeadingTag(byText.get(text) ?? "", headingLevel);
    if (translation === "") continue;
    const putAs = (words: string) => putOf(nodes, nodesMade(html, text, words));
    const put = putAs(translation) ?? putAs(withTagsForMarks(translation));
    if (put === undefined) continue;
    for (const { written, shown } of put.places) swap(written, shown);
    for (const [each, { shown }] of put.words) each.data = shown;
    puts.push(put);
  }
}

export function putWritten(): void {
  for (const { places, words } of puts.toReversed()) {
    for (const [text, { written, shown }] of words) if (text.data === shown) text.data = written;
    for (const { written, shown } of places) swap(shown, written);
  }
  puts = [];
}
