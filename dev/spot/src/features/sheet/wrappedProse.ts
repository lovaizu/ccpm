// Which lines of a file's source hold one wrapped passage of prose, and how the passage's
// translation lies over them. A sentence takes another order in another language, so a model that is
// asked for one line by line says the same on several lines. In doubt, lines stay apart, as a guess
// could show code or a key on another line than its own.
import { leavesIn, linesFrom1Of, treeOf } from "../../elements/leaves";
import { languageIdOf } from "./highlight";

/** `opening` and `closing` stay on the file's own line, such as the mark of a comment. */
type Line = { written: string; opening: string; words: string; closing: string; isMarked: boolean };

type Passage = [Line, ...Line[]];

export type JoinedSource = {
  /** Numbered as they stand here, so a number names a line of the file only where none joined. */
  texts: string[];
  laidOverLines: (shown: readonly string[]) => string[];
};

/** Lines in a row whose `text` reads as Markdown, with what stands around it taken off. */
type Row = { at: number; lines: { mark: string; text: string; closing: string }[] };

// A file of another name may hold code that spot has no grammar for.
const PLAIN_TEXT = /\.(?:txt|text)$|(?:^|\/)[A-Z]+$/;

const COMMENT_MARK = /^(\s*(?:\/\/[/!]?|#|--|;|\*))(?: |$)/;
const BLOCK_COMMENT_OPENS = /^\s*\/\*(?!.*\*\/)/;
const PYTHON_COMMENT_OR_STRING =
  /#[^\n]*|("""|''')(?:\\.|[^\\])*?\1|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/gs;
// A string that opens as a script does holds code.
const PROSE_OVER_LINES = /^["']{3}(?!#!)[^]*\n/;

const MARKS_OF_LISTS_AND_QUOTES = /^[\s>]*(?:(?:[-*+]|\d+[.)])\s+)*/;
const STARTS_ITS_OWN = /^[\s>]*(?:[•・]|@|[\p{L}\p{N}_-]+(?::(?:\s|$)|：))/u;
const ENDS_ITS_OWN = /(?: {2}|\\|<br\s*\/?>|:|[.!?。！？]["'”’)\]}」』）】〉》]* ?)$/i;
const DIRECTIVE =
  /^\s*(?:[a-z]+-(?:disable|enable|ignore|expect)|(?:istanbul|v8|c8) ignore|shellcheck |noqa\b)/;
const RULE_ALERT_OR_CODE =
  /^\s*([-=*_~#+.>])\1{2}|^[\s>]*\[!\w+\]|^\s*(?:[\w.]+ = |[\])])|\*\/|[;{}([=]$/;

function commentRowsIn(lines: readonly string[]): Row[] {
  const rows: (Row & { mark: string })[] = [];
  lines.forEach((line, at) => {
    const mark = COMMENT_MARK.exec(line)?.[1];
    if (mark === undefined) return;
    const open = rows.at(-1);
    const textFrom = mark.length + 1;
    const own = { mark: line.slice(0, textFrom), text: line.slice(textFrom), closing: "" };
    if (open?.mark === mark && open.at + open.lines.length === at) {
      open.lines.push(own);
    } else if (!mark.endsWith("*") || lines.slice(at - 1, at).some(opensBlockComment)) {
      // Elsewhere, a star may multiply, or mark an item of a list.
      rows.push({ mark, at, lines: [own] });
    }
  });
  return rows;
}

function opensBlockComment(line: string): boolean {
  return BLOCK_COMMENT_OPENS.test(line);
}

const indentOf = (line: string) => line.length - line.trimStart().length;

const THREE_QUOTES = 3;

function rowOfString(lines: readonly string[], { 0: string, index, input }: RegExpExecArray): Row {
  const at = input.slice(0, index).split("\n").length - 1;
  const own = lines.slice(at, at + string.split("\n").length);
  const indent = Math.min(...own.filter((line) => line.trim() !== "").map(indentOf));
  const textFrom = index - input.lastIndexOf("\n", index - 1) - 1 + THREE_QUOTES;
  const textTo = string.length - string.lastIndexOf("\n") - 1 - THREE_QUOTES;
  return {
    at,
    lines: own.map((line, nth) => {
      const from = nth === 0 ? textFrom : indent;
      const to = nth === own.length - 1 ? textTo : line.length;
      return { mark: line.slice(0, from), text: line.slice(from, to), closing: line.slice(to) };
    }),
  };
}

// The strings' lines are blank to the comments, as a string may hold what opens as a comment does.
function pythonRowsIn(lines: readonly string[]): Row[] {
  const strings = [...lines.join("\n").matchAll(PYTHON_COMMENT_OR_STRING)]
    .filter(([found]) => PROSE_OVER_LINES.test(found))
    .map((found) => rowOfString(lines, found));
  const isInString = (at: number) =>
    strings.some((row) => row.at <= at && at < row.at + row.lines.length);
  return [...strings, ...commentRowsIn(lines.map((line, at) => (isInString(at) ? "" : line)))];
}

function rowsIn(path: string, lines: readonly string[]): Row[] {
  const language = languageIdOf(path);
  if (language === "json" || language === "jsonc") return [];
  if (language === "python") return pythonRowsIn(lines);
  return language === "markdown" || (language === undefined && PLAIN_TEXT.test(path))
    ? [{ at: 0, lines: lines.map((text) => ({ mark: "", text, closing: "" })) }]
    : commentRowsIn(lines);
}

const withoutMarks = (text: string) => text.replace(MARKS_OF_LISTS_AND_QUOTES, "");

const standsAlone = (text: string) => DIRECTIVE.test(text) || RULE_ALERT_OR_CODE.test(text);

/** The lines of the row, from 0, that go on with the passage of the line before. */
function goingOnIn(texts: readonly string[]): number[] {
  return leavesIn(treeOf(texts.join("\n"))).flatMap((leaf) => {
    if (leaf.type !== "paragraph") return [];
    const { start, end } = linesFrom1Of(leaf);
    const own = texts.slice(start - 1, end);
    const columns = own.map((text) => text.length - withoutMarks(text).length);
    const endsApart = own.map((text) => ENDS_ITS_OWN.test(text) || standsAlone(text));
    return own.flatMap((text, nth) => {
      const isApart =
        nth === 0 ||
        endsApart[nth - 1] ||
        columns[nth] !== columns[0] ||
        STARTS_ITS_OWN.test(text) ||
        standsAlone(text);
      return isApart ? [] : [start - 1 + nth];
    });
  });
}

// Its translation is cut by width, which would show a change on a line that the diff doesn't mark.
function isMarkedInPart(passage: Passage): boolean {
  return passage.some(({ isMarked }) => isMarked) && !passage.every(({ isMarked }) => isMarked);
}

function passagesIn(
  path: string,
  lines: readonly string[],
  markedFrom1: ReadonlySet<number>,
): Passage[] {
  const own = lines.map((written, at): Line => {
    const isMarked = markedFrom1.has(at + 1);
    return { written, opening: "", words: written, closing: "", isMarked };
  });
  const goesOn = new Set<number>();
  for (const row of rowsIn(path, lines)) {
    for (const nth of goingOnIn(row.lines.map(({ text }) => text))) goesOn.add(row.at + nth);
    for (const [nth, { mark, text, closing }] of row.lines.entries()) {
      const words = withoutMarks(text);
      const opening = `${mark}${text.slice(0, text.length - words.length)}`;
      const isMarked = markedFrom1.has(row.at + nth + 1);
      const written = `${mark}${text}${closing}`;
      own[row.at + nth] = { written, opening, words, closing, isMarked };
    }
  }
  const passages: Passage[] = [];
  own.forEach((line, at) => {
    const open = passages.at(-1);
    if (open !== undefined && goesOn.has(at)) open.push(line);
    else passages.push([line]);
  });
  return passages.flatMap((passage) =>
    isMarkedInPart(passage) ? passage.map((line): Passage => [line]) : [passage],
  );
}

const JAPANESE = String.raw`[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}ー\u3000-\u303f\uff00-\uffef]`;
const NEVER_FIRST = String.raw`[、。，．・：；？！）」』】〉》〕｝…ー々ぁぃぅぇぉっゃゅょァィゥェォッャュョ,.;:?!)\]}]`;
const ENDS_IN_JAPANESE = new RegExp(`${JAPANESE}$`, "u");
const STARTS_IN_JAPANESE = new RegExp(`^${JAPANESE}`, "u");
const WIDE = new RegExp(JAPANESE, "gu");
// Japanese puts no space between its words, and a phrase mostly opens with one of these.
const OPENS_PHRASE = String.raw`[\p{sc=Han}\p{sc=Katakana}（「『【〈《〔｛]`;
const PLACE_TO_CUT = new RegExp(
  String.raw`(?<=\S)\s+(?!\s|${NEVER_FIRST})|(?<=[。、]|\p{sc=Hiragana}(?=${OPENS_PHRASE}))(?!\s|$|${NEVER_FIRST})`,
  "gu",
);
// A code span, a link, a tag, a value that the code fills in, or a URL.
const NEVER_CUT =
  /(?<!`)(`+)(?!`).*?(?<!`)\1(?!`)|!?\[[^\]]*\](?:\([^)]*\)|\[[^\]]*\])?|<[^<>]+>|\$\{[^{}]*\}|https?:\/\/[!-~]+/g;

function textOf(passage: Passage): string {
  const words = passage
    .map((line) => line.words)
    .reduce((before, next) => {
      const isOneText = ENDS_IN_JAPANESE.test(before.trimEnd()) && STARTS_IN_JAPANESE.test(next);
      return `${before.trimEnd()}${isOneText ? "" : " "}${next}`;
    });
  return `${passage[0].opening}${words}${closingOf(passage)}`;
}

const closingOf = (passage: Passage) => passage.map(({ closing }) => closing).join("");

const widthOf = (text: string) => text.length + (text.match(WIDE)?.length ?? 0);

function sharesOf(words: string, passage: Passage): string[] {
  const kept = [...words.matchAll(NEVER_CUT)];
  let places = [...words.matchAll(PLACE_TO_CUT)]
    .map(({ index }) => index)
    .filter((at) => !kept.some(({ index, 0: held }) => index < at && at < index + held.length));
  const widths = passage.map((line) => widthOf(line.words));
  const scale = widthOf(words) / widths.reduce((sum, width) => sum + width, 0);
  let from = 0;
  let target = 0;
  return widths.map((width, nth) => {
    const cutsLeft = widths.length - 1 - nth;
    target += width * scale;
    const isOff = (at: number) => Math.abs(widthOf(words.slice(0, at)) - target);
    // A place for each line after this one, while there are as many.
    const [nearest = words.length] = places
      .slice(0, Math.max(1, places.length - cutsLeft + 1))
      .toSorted((one, other) => isOff(one) - isOff(other));
    const to = cutsLeft === 0 ? words.length : nearest;
    const share = words.slice(from, to).trim();
    from = to;
    places = places.filter((at) => at > to);
    return share;
  });
}

function laidOver(passage: Passage, shown: string): string[] {
  if (passage.length === 1) return [shown];
  const [{ opening }, closing] = [passage[0], closingOf(passage)];
  const isInDoubt = !shown.startsWith(opening) || !shown.endsWith(closing);
  if (isInDoubt || shown === textOf(passage)) return passage.map(({ written }) => written);
  const shares = sharesOf(shown.slice(opening.length, shown.length - closing.length), passage);
  return passage.map((line, nth) => `${line.opening}${shares[nth]}${line.closing}`.trimEnd());
}

/** `markedFrom1` are the lines that a diff marks on the side that `lines` are of. */
export function joinedSource(
  path: string,
  lines: readonly string[],
  markedFrom1: ReadonlySet<number> = new Set(),
): JoinedSource {
  const passages = passagesIn(path, lines, markedFrom1);
  return {
    texts: passages.map(textOf),
    laidOverLines: (shown) =>
      shown.flatMap((line, at) =>
        passages.slice(at, at + 1).flatMap((passage) => laidOver(passage, line)),
      ),
  };
}
