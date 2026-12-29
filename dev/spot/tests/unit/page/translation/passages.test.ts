import "../browser";
import { expect, test } from "bun:test";
import { WAY_OF_NAMES, WAY_OF_PASSAGES } from "../../../../../../plugins/spot/contract/translation";
import {
  askedOf,
  namesAskedOf,
  passagesOf,
  translationIn,
} from "../../../../src/translation/passages";

const blockOf = (id: number, text: string) => ({ id, text });
const headingOf = (id: number, text: string, headingLevel: number) => ({ id, text, headingLevel });

test("Given blocks down a file, when they're cut into passages of at most 10 characters, then each passage takes the blocks that fill it to 10, the next block starts another, and a longer block goes alone, whole", () => {
  const [a, b, c, long, last] = [
    blockOf(0, "12345"),
    blockOf(1, "67890"),
    blockOf(4, "1"),
    blockOf(5, "12345678901"),
    blockOf(6, "1"),
  ];
  expect(passagesOf([a, b, c, long, last], 10)).toEqual([[a, b], [c], [long], [last]]);
});

test("Given no block, when it's cut into passages, then there is none", () => {
  expect(passagesOf([], 10)).toEqual([]);
});

const BLOCKS = [
  headingOf(0, "Notes", 1),
  blockOf(1, "Open the page."),
  blockOf(2, "Write the note."),
];
const FILE = { path: "README.md", form: "markdown" as const, blocks: BLOCKS };
const NAMES = [{ written: "note", name: "メモ" }];
const PASSAGE = BLOCKS.slice(1, 2);

test.each([
  ["with no names of the file", undefined],
  ["with the file's names", NAMES],
])("Given a passage %s, when it's asked for, then it goes with the whole file", (_, names) => {
  expect(askedOf(FILE, PASSAGE, { language: "ja", model: "haiku", names })).toEqual({
    language: "ja",
    model: "haiku",
    form: "markdown",
    blocks: PASSAGE,
    ...(names !== undefined && { names }),
    whole: BLOCKS,
  });
});

const BROKEN = {
  ...headingOf(1, "One.<br><br>Three.", 2),
  lines: ["One.", "", "Three."],
};

test("Given a block that hard line breaks part, when a passage of it is asked for, then each line that isn't blank goes as a block with the id of its place, in the passage as in the whole file", () => {
  const [title, last] = [headingOf(0, "Notes", 1), blockOf(4, "Pick a line.")];
  const lines = [headingOf(1, "One.", 2), headingOf(3, "Three.", 2)];
  const { blocks: asked, whole } = askedOf({ ...FILE, blocks: [title, BROKEN, last] }, [BROKEN], {
    language: "ja",
    model: "haiku",
    names: NAMES,
  });
  expect([asked, whole]).toEqual([lines, [title, ...lines, last]]);
});

test("Given a block that hard line breaks part, when its lines come back, then its translation holds each break where it stood", () => {
  const came = new Map([
    [1, "一。"],
    [3, "三。"],
  ]);
  expect(translationIn(came, BROKEN)).toEqual({ shown: "一。<br><br>三。", isWhole: true });
});

test("Given a block that hard line breaks part, when one of its lines is still to come, then it holds that line as written, and is not whole", () => {
  expect(translationIn(new Map([[1, "一。"]]), BROKEN)).toEqual({
    shown: "一。<br><br>Three.",
    isWhole: false,
  });
});

test("Given a block that hard line breaks part, when none of its lines came, then it has no translation", () => {
  expect(translationIn(new Map(), BROKEN)).toBeUndefined();
});

const [CODE_TOP, CODE_NEXT] = [blockOf(1, "// Notes"), blockOf(3, "// It keeps each note.")];
const CODE = { path: "src/a.ts", form: "source" as const, blocks: [CODE_TOP, CODE_NEXT] };
const CODE_TITLE = blockOf(0, "src/a.ts");

test("Given a code file, when a passage of it and its names are asked for, then each goes with the whole file, under the file's path as its title", () => {
  const whole = [CODE_TITLE, CODE_TOP, CODE_NEXT];
  const of = { language: "ja", form: "source" };
  expect<unknown[]>([
    askedOf(CODE, [CODE_NEXT], { language: "ja", model: "sonnet" }),
    namesAskedOf(CODE, "ja"),
  ]).toEqual([
    { ...of, model: "sonnet", blocks: [CODE_NEXT], whole },
    { ...of, whole },
  ]);
});

test("Given translations kept under the numbers of the ways of asking, when the form that a file's passage or names go in changes, then its number rises with it, so that the kept ones go to the model again", () => {
  const block = blockOf(1, "Open the page.");
  const file = { path: "a.ts", form: "source" as const, blocks: [block] };
  expect({
    passage: [WAY_OF_PASSAGES, askedOf(file, [block], { language: "ja", model: "haiku" })],
    names: [WAY_OF_NAMES, namesAskedOf(file, "ja")],
  }).toEqual({
    passage: [
      10,
      {
        language: "ja",
        model: "haiku",
        form: "source",
        blocks: [block],
        whole: [{ id: 0, text: "a.ts" }, block],
      },
    ],
    names: [5, { language: "ja", form: "source", whole: [{ id: 0, text: "a.ts" }, block] }],
  });
});
