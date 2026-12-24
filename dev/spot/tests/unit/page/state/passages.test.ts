import "../browser";
import { expect, test } from "bun:test";
import { askedOf, passagesOf, translationIn } from "../../../../src/state/passages";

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
  headingOf(1, "Install", 2),
  blockOf(2, "Run the installer."),
  headingOf(3, "Use", 2),
  headingOf(4, "Keep a note", 3),
  blockOf(5, "Open the page."),
  blockOf(6, "Pick a line."),
  blockOf(7, "Write the note."),
  blockOf(8, "Send it."),
  blockOf(9, "Read the answer."),
  blockOf(10, "Close the page."),
];
const FILE = { path: "README.md", form: "markdown" as const, blocks: BLOCKS };
const NAMES = [{ written: "note", name: "メモ" }];
const PASSAGE = BLOCKS.slice(7, 8);

test.each([
  ["Sonnet, while the file has no names", "sonnet" as const, undefined],
  ["Haiku, with the file's names", "haiku" as const, NAMES],
])(
  "Given a passage for %s, when it's asked for, then it goes with the whole file",
  (_, model, names) => {
    expect(askedOf(FILE, PASSAGE, { language: "ja", model, names })).toEqual({
      language: "ja",
      model,
      form: "markdown",
      blocks: PASSAGE,
      ...(names !== undefined && { names }),
      context: { whole: BLOCKS },
    });
  },
);

test("Given a passage for Sonnet with the file's names, when it's asked for, then it goes with the title, the headings that it lies under, and the 4 blocks before it and the 2 after", () => {
  expect(askedOf(FILE, PASSAGE, { language: "ja", model: "sonnet", names: NAMES })).toEqual({
    language: "ja",
    model: "sonnet",
    form: "markdown",
    blocks: PASSAGE,
    names: NAMES,
    context: {
      above: [BLOCKS[0], BLOCKS[3], BLOCKS[4]].filter((each) => each !== undefined),
      around: [...BLOCKS.slice(3, 7), ...BLOCKS.slice(8, 10)],
    },
  });
});

test("Given a passage whose blocks lie apart, one of them a heading, when it's asked for, then what's above and around each of them goes, and none of its own blocks twice", () => {
  const passage = [BLOCKS[4], BLOCKS[10]].filter((each) => each !== undefined);
  expect(askedOf(FILE, passage, { language: "ja", model: "sonnet", names: NAMES }).context).toEqual(
    {
      above: [BLOCKS[0], BLOCKS[3]].filter((each) => each !== undefined),
      around: [...BLOCKS.slice(0, 4), ...BLOCKS.slice(5, 10)],
    },
  );
});

test("Given a file with no title, when a passage of it is asked for, then only the headings that it lies under go above it", () => {
  const blocks = [headingOf(0, "Use", 2), blockOf(1, "Open the page."), blockOf(2, "Pick a line.")];
  expect(
    askedOf({ ...FILE, blocks }, blocks.slice(2), { language: "ja", model: "sonnet", names: [] })
      .context,
  ).toEqual({ above: blocks.slice(0, 1), around: blocks.slice(0, 2) });
});

const BROKEN = {
  ...headingOf(1, "One.<br><br>Three.", 2),
  lines: ["One.", "", "Three."],
};

test("Given a block that hard line breaks part, when a passage of it is asked for, then each line that isn't blank goes as a block with the id of its place, in the passage as in the file around it", () => {
  const [title, last] = [headingOf(0, "Notes", 1), blockOf(4, "Pick a line.")];
  const lines = [headingOf(1, "One.", 2), headingOf(3, "Three.", 2)];
  const { blocks: asked, context } = askedOf({ ...FILE, blocks: [title, BROKEN, last] }, [BROKEN], {
    language: "ja",
    model: "haiku",
    names: NAMES,
  });
  expect([asked, context]).toEqual([lines, { whole: [title, ...lines, last] }]);
});

test("Given a block that hard line breaks part, when its lines come back, then its translation holds each break where it stood", () => {
  const came = new Map([
    [1, "一。"],
    [3, "三。"],
  ]);
  expect(translationIn(came, BROKEN)).toBe("一。<br><br>三。");
});

test("Given a block that hard line breaks part, when one of its lines doesn't come back, then it has no translation", () => {
  expect(translationIn(new Map([[1, "一。"]]), BROKEN)).toBeUndefined();
});

const [CODE_TOP, CODE_NEXT] = [blockOf(1, "// Notes"), blockOf(3, "// It keeps each note.")];
const CODE = { path: "src/a.ts", form: "source" as const, blocks: [CODE_TOP, CODE_NEXT] };
const CODE_TITLE = blockOf(0, "src/a.ts");

test.each([
  [
    "with the file's names",
    [],
    { names: [], context: { above: [CODE_TITLE], around: [CODE_TOP] } },
  ],
  [
    "while the file has no names",
    undefined,
    { context: { whole: [CODE_TITLE, CODE_TOP, CODE_NEXT] } },
  ],
])(
  "Given a passage of a code file for Sonnet %s, when it's asked for, then its title is the file's path",
  (_, names, given) => {
    expect(askedOf(CODE, [CODE_NEXT], { language: "ja", model: "sonnet", names })).toEqual({
      language: "ja",
      model: "sonnet",
      form: "source",
      blocks: [CODE_NEXT],
      ...given,
    });
  },
);
