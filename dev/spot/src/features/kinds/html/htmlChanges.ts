import type { DefaultTreeAdapterMap } from "parse5";
import type { Diff } from "../../../../../../plugins/spot/contract/reads";
import { contentOf, markOf, readHtml } from "./htmlLines";

export type HtmlChanges = { marks: string[]; unshown: number };

export type Place = { heading: string } | { line: number };

type Parent = DefaultTreeAdapterMap["parentNode"];

type Element = Extract<Parent["childNodes"][number], { tagName: string }>;

type Item = {
  tag: string;
  mark: string | undefined;
  id: string | undefined;
  opening: string;
  keepsSpaces: boolean;
  content: (string | Item)[];
  children: Item[];
  comments: string[];
  words: Set<string>;
  inner: number;
  form: number;
};

type Pair = [Item, Item];

type Choice = { total: number; pair?: Pair; rest?: Choice };

type Chunk = { plain: string; full: string; inline: Item[] };

type Told = { marks: Set<string>; unshown: number; added: Item[]; removed: Item[] };

const NEVER_DRAWN = new Set([
  "area",
  "base",
  "datalist",
  "head",
  "link",
  "meta",
  "noscript",
  "script",
  "style",
  "template",
  "title",
]);
const NEVER_BOXED = new Set(["br", "optgroup", "option", "source", "track", "wbr"]);
const HEADING = /^h[1-6]$/;
const KEEPS_SPACES = new Set(["listing", "plaintext", "pre", "textarea", "xmp"]);
const HTML_SPACES = /[\t\n\f\r ]+/g;
const WORDS = new Intl.Segmenter(undefined, { granularity: "word" });

const NO_PAIR: Choice = { total: 0 };
const IDENTICAL = 10;
const SAME_ID = 5;

function spaced(text: string, keepsSpaces: boolean): string {
  return keepsSpaces ? text : text.replace(HTML_SPACES, " ").replace(/^ | $/g, "");
}

function wordsIn(text: string): string[] {
  return [...WORDS.segment(text)].filter((part) => part.isWordLike).map((part) => part.segment);
}

function numberOf(numbers: Map<string, number>, value: unknown): number {
  const key = JSON.stringify(value);
  const number = numbers.get(key) ?? numbers.size;
  numbers.set(key, number);
  return number;
}

function chunksOf(item: Item, splitting: ReadonlySet<Item>): Chunk[] {
  let chunk: Chunk = { plain: "", full: "", inline: [] };
  const chunks = [chunk];
  for (const part of item.content) {
    if (typeof part === "string") {
      chunk.plain += part;
      chunk.full += part;
    } else if (splitting.has(part)) {
      chunk = { plain: "", full: "", inline: [] };
      chunks.push(chunk);
    } else if (part.children.length === 0 && !NEVER_DRAWN.has(part.tag)) {
      chunk.full += part.content.join("");
      chunk.inline.push(part);
    }
  }
  return chunks.map(({ plain, full, inline }) => ({
    plain: spaced(plain, item.keepsSpaces),
    full: spaced(full, item.keepsSpaces),
    inline,
  }));
}

type Read = Omit<Item, "words" | "inner" | "form" | "children">;

function itemOf(read: Read, numbers: Map<string, number>): Item {
  const children = read.content.filter((part) => typeof part !== "string");
  const item: Item = { ...read, children, words: new Set(), inner: 0, form: 0 };
  const own = read.content.filter((part) => typeof part === "string").join(" ");
  for (const word of wordsIn(own)) item.words.add(word);
  for (const child of children) for (const word of child.words) item.words.add(word);
  const texts = chunksOf(item, new Set(children)).map((chunk) => chunk.plain);
  item.inner = numberOf(numbers, [texts, children.map((child) => child.form), read.comments]);
  item.form = numberOf(numbers, [read.opening, item.inner]);
  return item;
}

function readInto(read: Read, node: Parent, numbers: Map<string, number>): Item {
  for (const child of node.childNodes) {
    if ("tagName" in child) read.content.push(elementOf(child, read, numbers));
    else if ("value" in child) read.content.push(child.value);
    else if ("data" in child) read.comments.push(child.data.trim());
    else read.opening = JSON.stringify([child.name, child.publicId, child.systemId]);
  }
  return itemOf(read, numbers);
}

function elementOf(element: Element, holder: Read, numbers: Map<string, number>): Item {
  const attributes = element.attrs.map(({ name, value }) => [name, value]).sort();
  const item = readInto(
    {
      tag: element.tagName,
      mark: NEVER_BOXED.has(element.tagName) ? holder.mark : markOf(element),
      id: element.attrs.find(({ name }) => name === "id")?.value,
      opening: JSON.stringify([element.tagName, attributes]),
      keepsSpaces: holder.keepsSpaces || KEEPS_SPACES.has(element.tagName),
      content: [],
      comments: [],
    },
    contentOf(element),
    numbers,
  );
  for (const { value } of element.attrs) for (const word of wordsIn(value)) item.words.add(word);
  return item;
}

function documentOf(source: string, numbers: Map<string, number>): Item {
  const read: Read = {
    tag: "#document",
    mark: undefined,
    id: undefined,
    opening: "",
    keepsSpaces: false,
    content: [],
    comments: [],
  };
  return readInto(read, readHtml(source), numbers);
}

function sharedWords(old: Item, now: Item): number {
  const shared = [...old.words].filter((word) => now.words.has(word)).length;
  return shared / Math.max(old.words.size, now.words.size, 1);
}

function likeness(old: Item, now: Item): number {
  if (old.form === now.form) return IDENTICAL;
  if (old.tag !== now.tag) return old.inner === now.inner && old.words.size > 0 ? 1 : 0;
  if (old.id === undefined || now.id === undefined) return 1 + sharedWords(old, now);
  if (old.id === now.id) return SAME_ID;
  const shared = sharedWords(old, now);
  return shared === 0 ? 0 : 1 + shared;
}

function larger(best: Choice, next: Choice): Choice {
  return next.total > best.total ? next : best;
}

function bestPairs(old: readonly Item[], now: readonly Item[]): Pair[] {
  const rows: Choice[][] = [];
  const at = (row: number, column: number): Choice => rows[row]?.[column] ?? NO_PAIR;
  for (const [row, before] of [...old.entries()].reverse()) {
    const cells: Choice[] = [];
    rows[row] = cells;
    for (const [column, after] of [...now.entries()].reverse()) {
      const score = likeness(before, after);
      const rest = at(row + 1, column + 1);
      const pairing: Choice[] =
        score === 0 ? [] : [{ total: score + rest.total, pair: [before, after], rest }];
      cells[column] = [...pairing, at(row + 1, column), at(row, column + 1)].reduce(larger);
    }
  }
  const pairs: Pair[] = [];
  for (let choice: Choice | undefined = at(0, 0); choice; choice = choice.rest) {
    if (choice.pair) pairs.push(choice.pair);
  }
  return pairs;
}

function identicalFromStart(old: readonly Item[], now: readonly Item[]): Pair[] {
  const pairs: Pair[] = [];
  for (const [index, before] of old.entries()) {
    const after = now[index];
    if (before.form !== after?.form) break;
    pairs.push([before, after]);
  }
  return pairs;
}

function pairsOf(old: readonly Item[], now: readonly Item[]): Pair[] {
  const head = identicalFromStart(old, now);
  const oldRest = old.slice(head.length);
  const nowRest = now.slice(head.length);
  const tail = identicalFromStart(oldRest.toReversed(), nowRest.toReversed());
  const between = bestPairs(
    oldRest.slice(0, oldRest.length - tail.length),
    nowRest.slice(0, nowRest.length - tail.length),
  );
  return [...head, ...between, ...tail];
}

function ownChange(old: Item, now: Item, pairs: Pair[]): { changed: boolean; unwrapped: Item[] } {
  const before = chunksOf(old, new Set(pairs.map(([item]) => item)));
  const after = chunksOf(now, new Set(pairs.map(([, item]) => item)));
  let changed = old.opening !== now.opening;
  const unwrapped: Item[] = [];
  for (const [index, was] of before.entries()) {
    const is = after[index];
    if (was.plain === is?.plain || was.plain === is?.full) continue;
    changed = true;
    if (was.full === is?.plain) unwrapped.push(...was.inline);
  }
  return { changed, unwrapped };
}

function tellChanged(told: Told, item: Item, drawn: boolean): void {
  if (drawn && item.mark !== undefined) told.marks.add(item.mark);
  else told.unshown += 1;
}

function tellNew(told: Told, item: Item, drawn: boolean): void {
  const unwritten = drawn && !NEVER_DRAWN.has(item.tag) && item.mark === undefined;
  if (unwritten && item.children.length > 0) {
    for (const child of item.children) tellNew(told, child, drawn);
  } else tellChanged(told, item, drawn && !NEVER_DRAWN.has(item.tag));
}

function countChangedComments(old: readonly string[], now: readonly string[]): number {
  const left = [...old];
  let added = 0;
  for (const comment of now) {
    const at = left.indexOf(comment);
    if (at === -1) added += 1;
    else left.splice(at, 1);
  }
  return Math.max(added, left.length);
}

function compare(told: Told, old: Item, now: Item, drawnAbove: boolean): void {
  if (old.form === now.form) return;
  if (NEVER_DRAWN.has(now.tag) && now.tag !== "head") {
    told.unshown += 1;
    return;
  }
  const drawn = drawnAbove && now.tag !== "head";
  const pairs = pairsOf(old.children, now.children);
  const { changed, unwrapped } = ownChange(old, now, pairs);
  if (changed) tellChanged(told, now, drawn);
  told.unshown += countChangedComments(old.comments, now.comments);
  const kept = new Set([...pairs.flat(), ...unwrapped]);
  told.removed.push(...old.children.filter((child) => !kept.has(child)));
  for (const child of now.children) {
    if (kept.has(child)) continue;
    told.added.push(child);
    tellNew(told, child, drawn);
  }
  for (const [before, after] of pairs) compare(told, before, after, drawn);
}

function countGone(removed: readonly Item[], added: readonly Item[]): number {
  const arrived = new Map<number, number>();
  const arrive = (item: Item): void => {
    arrived.set(item.form, (arrived.get(item.form) ?? 0) + 1);
    item.children.forEach(arrive);
  };
  added.forEach(arrive);
  return removed.filter((item) => {
    const left = arrived.get(item.form) ?? 0;
    const tellsApart = item.words.size > 0;
    if (!tellsApart || left === 0) return true;
    arrived.set(item.form, left - 1);
    return false;
  }).length;
}

function inFileOrder(marks: Set<string>): string[] {
  return [...marks].sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
}

export function htmlChanges(sides: Diff["sides"]): HtmlChanges {
  if (sides === null) return { marks: [], unshown: 0 };
  const numbers = new Map<string, number>();
  const told: Told = { marks: new Set(), unshown: 0, added: [], removed: [] };
  compare(told, documentOf(sides.old, numbers), documentOf(sides.new, numbers), true);
  return {
    marks: inFileOrder(told.marks),
    unshown: told.unshown + countGone(told.removed, told.added),
  };
}

function stylesIn(node: Parent): string[] {
  return node.childNodes.flatMap((child) => {
    if (!("tagName" in child)) return [];
    const valueOf = (name: string) => child.attrs.find((each) => each.name === name)?.value;
    if (child.tagName === "style") {
      return [JSON.stringify([valueOf("media"), spaced(wordsShownBy(child), false)])];
    }
    if (child.tagName === "link" && /\bstylesheet\b/i.test(valueOf("rel") ?? "")) {
      return [JSON.stringify([valueOf("media"), valueOf("href")])];
    }
    return stylesIn(child);
  });
}

export function changesStyles(sides: Diff["sides"]): boolean {
  if (sides === null) return false;
  const [old, now] = [stylesIn(readHtml(sides.old)), stylesIn(readHtml(sides.new))];
  return JSON.stringify(old) !== JSON.stringify(now);
}

function drawableIn(node: Parent): Element[] {
  return node.childNodes.flatMap((child) => {
    if (!("tagName" in child) || NEVER_DRAWN.has(child.tagName)) return [];
    return [child, ...drawableIn(child)];
  });
}

function wordsShownBy(node: Parent): string {
  return node.childNodes
    .map((child) => {
      if ("value" in child) return child.value;
      if (!("tagName" in child) || NEVER_DRAWN.has(child.tagName)) return "";
      return child.tagName === "br" ? " " : wordsShownBy(child);
    })
    .join("");
}

function nearestHeading(element: Element): string | undefined {
  for (let holder: Parent | null = element; holder;) {
    const inOrder = [...(holder === element ? [element] : []), ...drawableIn(holder)];
    const at = inOrder.indexOf(element);
    const headings = inOrder.flatMap((each, index) => {
      if (!HEADING.test(each.tagName)) return [];
      const words = spaced(wordsShownBy(each), false);
      return words === "" ? [] : [{ words, index }];
    });
    const nearest = headings.findLast(({ index }) => index <= at) ?? headings[0];
    if (nearest) return nearest.words;
    holder = "parentNode" in holder ? holder.parentNode : null;
  }
  return undefined;
}

export function placeOfMark(source: string, mark: string): Place {
  const element = drawableIn(readHtml(source)).find((each) => markOf(each) === mark);
  const heading = element && nearestHeading(element);
  return heading === undefined ? { line: Number(mark.split(":")[0]) } : { heading };
}
