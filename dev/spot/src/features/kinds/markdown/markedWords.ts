import { type ChangeObject, diffWords } from "diff";
import type { PhrasingContent } from "mdast";
import { toString } from "mdast-util-to-string";
import type { Change } from "../../../elements/markdownView/rendered";

export type BlockInFile = { block: { children: PhrasingContent[] }; fileText: string };

const WORDS_OF_BROWSER_LANGUAGE = new Intl.Segmenter(undefined, { granularity: "word" });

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

const UNSPACED_SCRIPTS = /[\p{scx=Han}\p{scx=Hiragana}\p{scx=Katakana}]/u;

const isUnspaced = (character: string | undefined) =>
  character !== undefined && UNSPACED_SCRIPTS.test(character);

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
      if (!(isUnspaced(last) && isUnspaced(first))) child.apartFromRemoved = true;
    } else if ("children" in child) setApartIn(child.children);
  });
}

export function markedWordsOf(old: BlockInFile, now: BlockInFile): PhrasingContent[] | undefined {
  const standIns: StandIns = { bySource: new Map(), nodes: new Map() };
  const oldWords = wordsOf(old.block.children, old.fileText, standIns);
  const newWords = wordsOf(now.block.children, now.fileText, standIns);
  const parts = diffWords(oldWords, newWords, { intlSegmenter: WORDS_OF_BROWSER_LANGUAGE });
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
