import "../browser";
import { expect, test } from "bun:test";
import { askedOf, passagesOf } from "../../../../src/state/passages";

// TODO(rn@ccpm): 003 builds these, and 005 the title of a source, and each takes `failing` off its
// cases.
const blockOf = (id: number, text: string) => ({ id, text });
const headingOf = (id: number, text: string, headingLevel: number) => ({ id, text, headingLevel });

test.failing(
  "Given blocks down a file, when they're cut into passages of at most 10 characters, then each passage takes the blocks that fill it to 10, the next block starts another, and a longer block goes alone, whole",
  () => {
    const [a, b, c, long, last] = [
      blockOf(0, "12345"),
      blockOf(1, "67890"),
      blockOf(4, "1"),
      blockOf(5, "12345678901"),
      blockOf(6, "1"),
    ];
    expect(passagesOf([a, b, c, long, last], 10)).toEqual([[a, b], [c], [long], [last]]);
  },
);

test.failing("Given no block, when it's cut into passages, then there is none", () => {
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

test.failing.each([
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

test.failing(
  "Given a passage for Sonnet with the file's names, when it's asked for, then it goes with the title, the headings that it lies under, and the 4 blocks before it and the 2 after",
  () => {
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
  },
);

test.failing(
  "Given a passage of a code file for Sonnet with the file's names, when it's asked for, then its title is the file's path",
  () => {
    const [first, second] = [blockOf(1, "// Notes"), blockOf(3, "// It keeps each note.")];
    const file = { path: "src/a.ts", form: "source" as const, blocks: [first, second] };
    expect(askedOf(file, [second], { language: "ja", model: "sonnet", names: [] })).toEqual({
      language: "ja",
      model: "sonnet",
      form: "source",
      blocks: [second],
      names: [],
      context: { above: [blockOf(0, "src/a.ts")], around: [first] },
    });
  },
);
