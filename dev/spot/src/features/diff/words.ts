// TODO(rn@ccpm): moves to features/kinds/markdown/, as only renderedDiff.ts reads it.
// Which words of a block that a pull request rewrote it added and removed, and whether the block
// reads better with its words marked than as a removed block and an added block.
import { type ChangeObject, diffWords } from "diff";
import type { PhrasingContent } from "mdast";
import { toString } from "mdast-util-to-string";
import type { Change } from "../../elements/rendered";

/** `text` is the whole file that `block` lies in. */
export type BlockInFile = { block: { children: PhrasingContent[] }; text: string };

// The browser's own split of its language into words, so that Japanese, which puts no space
// between its words, compares word by word.
const SEGMENTER = new Intl.Segmenter(undefined, { granularity: "word" });

// An inline node that holds no text, such as inline code or an image, compares as one word: one
// character of Unicode's Supplementary Private Use Area-B, which no text of a file holds, for each
// source of such a node.
const FIRST_STAND_IN = 0x10_00_00;
const STAND_IN = /[\u{100000}-\u{10FFFD}]/u;
const STAND_IN_LENGTH = String.fromCodePoint(FIRST_STAND_IN).length;

type StandIns = { bySource: Map<string, string>; nodes: Map<string, PhrasingContent> };

function standInOf(node: PhrasingContent, text: string, standIns: StandIns): string {
  const source = text.slice(node.position?.start.offset, node.position?.end.offset);
  let standIn = standIns.bySource.get(source);
  if (standIn === undefined) {
    standIn = String.fromCodePoint(FIRST_STAND_IN + standIns.bySource.size);
    standIns.bySource.set(source, standIn);
  }
  standIns.nodes.set(standIn, node);
  return standIn;
}

function wordsOf(children: PhrasingContent[], text: string, standIns: StandIns): string {
  return children
    .map((child) => {
      if (child.type === "text") return child.value;
      if ("children" in child) return wordsOf(child.children, text, standIns);
      return standInOf(child, text, standIns);
    })
    .join("");
}

const visibleCountOf = (words: string) => [...words.replaceAll(/\s/gu, "")].length;

// Marks over most of a block read worse than two copies of it.
function isRewrittenMostly(parts: ChangeObject<string>[], old: string, now: string): boolean {
  const kept = parts
    .filter((part) => !part.added && !part.removed)
    .reduce((count, part) => count + visibleCountOf(part.value), 0);
  return kept * 2 < Math.max(visibleCountOf(old), visibleCountOf(now));
}

function changeOf(change: Change["change"], children: PhrasingContent[]): Change {
  return { type: "change", change, children };
}

function removedOf(words: string, standIns: StandIns): Change {
  const children = words
    .split(new RegExp(`(${STAND_IN.source})`, "u"))
    .filter((piece) => piece !== "")
    .map((piece): PhrasingContent => {
      const node = standIns.nodes.get(piece);
      return node === undefined ? { type: "text", value: piece } : structuredClone(node);
    });
  return changeOf("removed", children);
}

type Removal = { at: number; words: string };
type Span = { start: number; end: number; added: boolean };

// Walks the new block's words in order, each removal going before the new words at its place.
class Marker {
  private at = 0;
  private next = 0;
  constructor(
    private readonly removals: Removal[],
    private readonly spans: Span[],
    private readonly standIns: StandIns,
  ) {}

  private removedHere(): Change[] {
    const here: Change[] = [];
    for (
      let removal = this.removals[this.next];
      removal?.at === this.at;
      removal = this.removals[++this.next]
    ) {
      here.push(removedOf(removal.words, this.standIns));
    }
    return here;
  }

  private spanHere(): Span {
    const span = this.spans.find((each) => each.start <= this.at && this.at < each.end);
    /* istanbul ignore if -- the spans cover each word of the new block */
    if (span === undefined) throw new Error(`no span holds the word at ${this.at}`);
    return span;
  }

  private textOf(value: string): PhrasingContent[] {
    const start = this.at;
    const end = start + value.length;
    const marked: PhrasingContent[] = [];
    while (this.at < end) {
      marked.push(...this.removedHere());
      const span = this.spanHere();
      const until = Math.min(span.end, end);
      const words: PhrasingContent = {
        type: "text",
        value: value.slice(this.at - start, until - start),
      };
      marked.push(span.added ? changeOf("added", [words]) : words);
      this.at = until;
    }
    return marked;
  }

  marked(children: PhrasingContent[]): PhrasingContent[] {
    return children.flatMap((child): PhrasingContent[] => {
      if (child.type === "text") return this.textOf(child.value);
      if ("children" in child) {
        return [{ ...child, children: this.marked(child.children) }];
      }
      const removed = this.removedHere();
      const added = this.spanHere().added;
      this.at += STAND_IN_LENGTH;
      return [...removed, added ? changeOf("added", [child]) : child];
    });
  }

  rest(): Change[] {
    return this.removedHere();
  }
}

// Scripts that put no space between their words, so that a removed word and the added one after it
// read apart as they stand.
const UNSPACED = /[\p{scx=Han}\p{scx=Hiragana}\p{scx=Katakana}]/u;

const isUnspaced = (character: string | undefined) =>
  character !== undefined && UNSPACED.test(character);

function setApartIn(children: PhrasingContent[]): void {
  children.forEach((child, index) => {
    const before = children[index - 1];
    if (
      child.type === "change" &&
      child.change === "added" &&
      before?.type === "change" &&
      before.change === "removed"
    ) {
      const last = [...toString(before)].at(-1);
      const first = [...toString(child)][0];
      if (!(isUnspaced(last) && isUnspaced(first))) child.apart = true;
    } else if ("children" in child) setApartIn(child.children);
  });
}

export function markedWordsOf(old: BlockInFile, now: BlockInFile): PhrasingContent[] | undefined {
  const standIns: StandIns = { bySource: new Map(), nodes: new Map() };
  const oldWords = wordsOf(old.block.children, old.text, standIns);
  const newWords = wordsOf(now.block.children, now.text, standIns);
  const parts = diffWords(oldWords, newWords, { intlSegmenter: SEGMENTER });
  if (parts.every((part) => !part.added && !part.removed)) return undefined;
  if (isRewrittenMostly(parts, oldWords, newWords)) return undefined;
  const removals: Removal[] = [];
  const spans: Span[] = [];
  let at = 0;
  for (const part of parts) {
    if (part.removed) {
      removals.push({ at, words: part.value });
      continue;
    }
    spans.push({ start: at, end: at + part.value.length, added: part.added });
    at += part.value.length;
  }
  const marker = new Marker(removals, spans, standIns);
  const marked = [...marker.marked(now.block.children), ...marker.rest()];
  setApartIn(marked);
  return marked;
}
