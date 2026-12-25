import { asked, bodiesAsked, commandIdAt, notices } from "../../browser";
import { afterEach, expect, test } from "bun:test";
import { settle as settleResult } from "../../../../../src/state/commands";
import { after, choose, toggleNamed } from "../../mount";
import { changeFile, showFile } from "./shownFile";

const PATH = "config/data.json";

const LONG = "This note runs on past eighty characters, so that the page shows it as a paragraph.";

const DOCUMENT = [
  "{",
  '  "name": "spot",',
  '  "server": {',
  '    "port": 8080',
  "  },",
  '  "users": [',
  '    { "name": "Ann", "role": "owner" },',
  '    { "name": "Bo", "role": "guest" }',
  "  ],",
  '  "tags": ["a", "b"],',
  `  "note": "${LONG}"`,
  "}",
];

let page: HTMLElement | undefined;

afterEach(() => {
  getSelection()?.removeAllRanges();
});

/** `runs` is how many runs of the file go to be translated. */
async function show(lines: string[], runs = 0): Promise<void> {
  page = await showFile(PATH, lines, runs);
}

// The file's header, whose number is 0, names the file in a heading of its own.
const textsOf = (selector: string) =>
  [...(page?.querySelectorAll(selector) ?? [])]
    .filter((each) => each.closest('[data-line="0"]') === null)
    .map((each) => each.textContent);

function shown() {
  return {
    headings: textsOf("h1, h2, h3, h4, h5, h6"),
    // A pair's name follows its number in the margin, as the number has no place of its own in a
    // description list.
    pairs: [...(page?.querySelectorAll("dt") ?? [])].map((name) => [
      [...name.childNodes]
        .filter((each) => each.nodeName !== "BUTTON")
        .map((each) => each.textContent)
        .join(""),
      name.nextElementSibling?.textContent,
    ]),
    columns: textsOf("th"),
    cells: textsOf("td"),
    items: textsOf("ul > li"),
    paragraphs: textsOf("p"),
    switch: page?.querySelector('[role="radio"]') !== null,
  };
}

function form(): string | undefined {
  return (
    page
      ?.querySelector<HTMLTextAreaElement>('textarea[aria-label^="Comment on"]')
      ?.getAttribute("aria-label") ?? undefined
  );
}

function pickText(selector: string, text: string): Promise<void> {
  const part = [...(page?.querySelectorAll<HTMLElement>(selector) ?? [])].find(
    (each) => each.textContent === text,
  );
  return after(() => part?.click());
}

test("Given a JSON file of a pair, a nested object, an array of objects of one shape, an array of strings, and a long string, when the page shows it, then it reads as a document: a pair, a heading with its pair, a table, a list, and a paragraph, with the switch to its source", async () => {
  await show(DOCUMENT);
  expect(shown()).toEqual({
    headings: ["server", "users", "tags", "note"],
    pairs: [
      ["name", "spot"],
      ["port", "8080"],
    ],
    columns: ["name", "role"],
    cells: ["Ann", "owner", "Bo", "guest"],
    items: ["a", "b"],
    paragraphs: [LONG],
    switch: true,
  });
});

// Six objects nested, each holding the next, the deepest holding a pair.
const DEEP = ['{"a": {"b": {"c": {"d": {"e": {"f": {', '  "g": 1', "}}}}}}}"];

test("Given a JSON file of objects nested six deep, when the page shows it, then its top name is a heading one level below the pane's heading of the file, each deeper name a heading one level more through the sixth, and the deeper names bold labels with no heading level", async () => {
  await show(DEEP);
  const paneLevel = Number(page?.querySelector('[data-line="0"] h2')?.tagName.slice(1));
  expect([
    paneLevel,
    [...(page?.querySelectorAll("h1, h2, h3, h4, h5, h6, [aria-level]") ?? [])]
      .filter((each) => each.closest('[data-line="0"]') === null)
      .map((each) => `${each.tagName} ${each.textContent}`),
    [...(page?.querySelectorAll(".font-semibold") ?? [])]
      .filter((each) => each.closest("h3, h4, h5, h6, dt") === null && !/^H\d$/.test(each.tagName))
      .map((each) => [each.textContent, each.nextElementSibling?.classList.contains("border-l-2")]),
  ]).toEqual([
    2,
    ["H3 a", "H4 b", "H5 c", "H6 d"],
    [
      ["e", true],
      ["f", true],
    ],
  ]);
});

test("Given a JSON file of objects nested six deep, when the page shows it, then each name over an object stands over its content indented behind a line, the top's at the third level's size and each deeper one's at one size of its own, in the text's color", async () => {
  await show(DEEP);
  const names = [...(page?.querySelectorAll("h3, h4, h5, h6, div") ?? [])].filter((each) =>
    ["a", "b", "c", "d", "e", "f"].includes(each.textContent ?? ""),
  );
  const looks = names.map((each) => each.className);
  expect([
    names.map((each) => [
      each.textContent,
      each.nextElementSibling?.classList.contains("border-l-2"),
    ]),
    looks[0]?.includes("text-heading-3"),
    new Set(looks.slice(1)).size,
    looks.some((look) => look.includes("text-ink-muted")),
  ]).toEqual([
    [
      ["a", true],
      ["b", true],
      ["c", true],
      ["d", true],
      ["e", true],
      ["f", true],
    ],
    true,
    1,
    false,
  ]);
});

test("Given a JSON file of objects nested six deep, when the user picks the label of the sixth, then the comment form opens on its object's lines and its path", async () => {
  await show(DEEP);
  await pickText("div", "f");
  expect(form()).toBe("Comment on lines 1-3, a.b.c.d.e.f");
});

test("Given a JSON file whose empty strings are a pair's value, a table's cells, and a list's item, when the page shows it, then each reads as an empty string, as JSON writes it", async () => {
  await show([
    "{",
    '  "stdout": "",',
    '  "calls": [{ "out": "", "code": 0 }, { "out": "", "code": 1 }],',
    '  "tags": ["a", ""]',
    "}",
  ]);
  expect([shown().pairs, shown().cells, shown().items]).toEqual([
    [["stdout", '""']],
    ['""', "0", '""', "1"],
    ["a", '""'],
  ]);
});

test.each([
  ["an empty object", "{}"],
  ["an empty array", "[]"],
])(
  "Given a JSON file where %s is a pair's value and a list's item, when the page shows it, then each reads as JSON writes it, with no heading over nothing",
  async (_given, empty) => {
    await show(["{", `  "options": ${empty},`, `  "runs": ["a", ${empty}]`, "}"]);
    expect([shown().headings, shown().pairs, shown().items]).toEqual([
      ["runs"],
      [["options", empty]],
      ["a", empty],
    ]);
  },
);

test.each([
  ["an empty object", "{}"],
  ["an empty array", "[]"],
])(
  "Given a JSON file whose whole value is %s, when the page shows it, then it reads as JSON writes it",
  async (_given, empty) => {
    await show([empty]);
    expect(shown().paragraphs).toEqual([empty]);
  },
);

test("Given a JSON file of a list under a heading whose item starts with a heading, when the page shows it, then the margin holds the numbers of the headings and the pair alone, as the list's own would lie on its item's first", async () => {
  await show([
    "{",
    '  "steps": [',
    "    {",
    '      "step": {',
    '        "id": 1',
    "      }",
    "    },",
    '    "done"',
    "  ]",
    "}",
  ]);
  expect(textsOf('button[aria-label^="Line"]')).toEqual(["2", "4", "5"]);
});

test("Given a JSON file whose pairs stand at its top before and after a heading, and under it, when the page shows it, then the top's pairs are one description list before the heading's, each pair a group of its name and its value", async () => {
  await show([
    "{",
    '  "name": "spot",',
    '  "version": "0.1.0",',
    '  "server": {',
    '    "port": 8080,',
    '    "host": "localhost"',
    "  },",
    '  "last": true',
    "}",
  ]);
  expect(
    [...(page?.querySelectorAll("dl") ?? [])].map((list) =>
      [...list.children].map((group) =>
        [group.tagName, ...[...group.children].map((each) => each.tagName)].join(" "),
      ),
    ),
  ).toEqual([
    ["DIV DT DD", "DIV DT DD", "DIV DT DD"],
    ["DIV DT DD", "DIV DT DD"],
  ]);
});

test("Given a JSON file whose pairs stand together, when the user picks the value of the second pair, then the comment form opens on that pair's line and its path alone", async () => {
  await show(["{", '  "name": "spot",', '  "version": "0.1.0"', "}"]);
  await pickText("dd", "0.1.0");
  expect(form()).toBe("Comment on line 3, version");
});

test("Given a JSON file shown as a document, when the user picks the value of a pair, then the comment form opens on its line and its path in the JSON", async () => {
  await show(DOCUMENT);
  await pickText("dd", "8080");
  expect(form()).toBe("Comment on line 4, server.port");
});

test("Given a JSON file shown as a document, when the user picks a cell of its table, then the comment form opens on the cell's line and its path in the JSON", async () => {
  await show(DOCUMENT);
  await pickText("td [data-start]", "guest");
  expect(form()).toBe("Comment on line 8, users[1].role");
});

// As the user drags over the words and lets go, which ends in a press on the element under them.
function selectWords(text: string, fromOffset: number, toOffset: number): Promise<void> {
  const walker = document.createTreeWalker(page ?? document.body, NodeFilter.SHOW_TEXT);
  let words: Node | null = walker.nextNode();
  while (words !== null && words.textContent !== text) words = walker.nextNode();
  const at = words;
  if (at === null) throw new Error(`no words "${text}" on the page`);
  getSelection()?.setBaseAndExtent(at, fromOffset, at, toOffset);
  return after(() => at.parentElement?.click());
}

test("Given a JSON file shown as a document, when the user selects a word in a cell of its table, then the comment form opens on the cell's line and its path in the JSON, as a pick of the cell does", async () => {
  await show(DOCUMENT);
  await selectWords("guest", 0, 3);
  expect(form()).toBe("Comment on line 8, users[1].role");
});

test("Given a JSON file shown as a document, when the user picks the heading of a nested object, then the comment form opens on the object's lines and its path", async () => {
  await show(DOCUMENT);
  await pickText("h1, h2, h3, h4, h5, h6", "server");
  expect(form()).toBe("Comment on lines 3-5, server");
});

test("Given a JSON file shown as a document, when the user chooses Source, then its lines show as written", async () => {
  await show(DOCUMENT);
  await after(() => choose(page, "Source"));
  expect([shown().headings, textsOf("[data-line]").length]).toEqual([[], DOCUMENT.length]);
});

test("Given a .json file with a comment, which isn't strict JSON, when the page shows it, then its lines show as code, with no switch of the view, as before", async () => {
  const lines = ["{", "  // the port", '  "port": 8080', "}"];
  await show(lines);
  expect([shown(), textsOf("[data-line]").length]).toEqual([
    {
      headings: [],
      pairs: [],
      columns: [],
      cells: [],
      items: [],
      paragraphs: [],
      switch: false,
    },
    lines.length,
  ]);
});

test("Given a JSON file shown as a document, when Claude Code's edit leaves it with a comma after its last value, then it shows as code, with no switch of the view", async () => {
  await show(['{"port": 8080}']);
  await changeFile(PATH, ['{"port": 8080,}']);
  expect([shown().pairs, shown().switch, textsOf("[data-line]")]).toEqual([
    [],
    false,
    ['1{"port": 8080,}'],
  ]);
});

const marked = () =>
  [...(page?.querySelectorAll(".bg-mark") ?? [])].map((part) => part.textContent);

test.each([
  [
    "an item of a list",
    "ul > li .cursor-pointer",
    "green",
    ['{"tags": [', '  "red",', '  "green"', "]}"],
    ['{"tags": [', '  "zero",', '  "red",', '  "green"', "]}"],
    ["green"],
  ],
  [
    "a cell of a table",
    "td [data-start]",
    "b",
    ['{"values": [', '  {"t": "a", "n": 1},', '  {"t": "b", "n": 2}', "]}"],
    [
      '{"values": [',
      '  {"t": "z", "n": 0},',
      '  {"t": "a", "n": 1},',
      '  {"t": "b", "n": 2}',
      "]}",
    ],
    ["b"],
  ],
  [
    "an item that shares its line with others, whose own path moves off the line",
    "ul > li .cursor-pointer",
    "red",
    ['{"tags": [', '  "red", "green"', "]}"],
    ['{"tags": [', '  "zero",', '  "one",', '  "red", "green"', "]}"],
    [],
  ],
  [
    "an item that shares its line with others, whose path stays",
    "ul > li .cursor-pointer",
    "green",
    ['{"tags": [', '  "red", "green"', "]}"],
    ['{"name": "spot",', '"tags": [', '  "red", "green"', "]}"],
    ["green"],
  ],
  [
    "the table that is the whole value, which has no path,",
    "th",
    "t",
    ['[{"t": "a"},', ' {"t": "b"}]'],
    ["", '[{"t": "a"},', ' {"t": "b"}]'],
    // The number in the margin, then the table's name and values.
    ["2tab"],
  ],
])(
  "Given the comment form open on %s of a JSON file, when a fix adds to the file before it, then the mark lies on that part alone, or on none where several may be it",
  async (_given, selector, text, before, after, marks) => {
    await show(before);
    await pickText(selector, text);
    await changeFile(PATH, after);
    expect(marked()).toEqual(marks);
  },
);

const translate = () => toggleNamed(page, "Translate");

// Each case's file holds a run of its own, named by `tag`, as the page asks for a run once. One run,
// as no blank line parts it. The page asks for the file's lines first, then for the run's
// translation.
const noteOf = (tag: string) => [
  "{",
  '  "name": "spot",',
  `  "note": "開いてすぐ読めます。${tag}"`,
  "}",
];

const RUN = 1;

async function translateNote(
  tag: string,
  view: "Rendered" | "Source" = "Rendered",
): Promise<unknown[]> {
  await show(noteOf(tag), 1);
  if (view === "Source") await after(() => choose(page, "Source"));
  asked.length = 0;
  await after(() => translate()?.click());
  const sent = bodiesAsked();
  settleResult(commandIdAt(RUN), {
    translations: [
      {
        lineNumber: 3,
        prose: `開いてすぐ読めます。${tag}`,
        translation: `It reads as soon as it opens. ${tag}`,
      },
    ],
  });
  await after(() => {});
  return sent;
}

const linesShown = () => [...(page?.querySelectorAll("li") ?? [])].map((each) => each.textContent);

test("Given a JSON file in Japanese drawn as a document, when the page shows it, then it reads as written with Translate off, and none goes to be translated", async () => {
  await show(noteOf("off"));
  expect([shown().pairs, translate()?.getAttribute("aria-pressed"), bodiesAsked()]).toEqual([
    [
      ["name", "spot"],
      ["note", "開いてすぐ読めます。off"],
    ],
    "false",
    [{ command: "file", params: { path: PATH } }],
  ]);
});

test("Given a JSON file in Japanese drawn as a document, when the user turns translation on, then its run goes to be translated as source, and the document reads the translated values under the names as written", async () => {
  const sent = await translateNote("on");
  expect([sent, shown().pairs]).toEqual([
    [
      {
        command: "translate",
        params: { text: noteOf("on").join("\n"), language: "en", form: "source" },
      },
    ],
    [
      ["name", "spot"],
      ["note", "It reads as soon as it opens. on"],
    ],
  ]);
});

test("Given a JSON file translated as a document, when the user picks a translated value, then the comment form opens on its line and its path, as on the file as written", async () => {
  await translateNote("pick");
  await pickText("dd", "It reads as soon as it opens. pick");
  expect(form()).toBe("Comment on line 3, note");
});

test("Given a JSON file shown as Source, when the user turns translation on, then its lines show from the translation, each on its number", async () => {
  await translateNote("source", "Source");
  expect(linesShown()).toEqual([
    "1{",
    '2  "name": "spot",',
    '3  "note": "It reads as soon as it opens. source"',
    "4}",
  ]);
});

// Two runs, as a blank line parts them: the name's, lines 1 to 2, and the note's, lines 4 to 5.
const twoRunsOf = (tag: string) => [
  "{",
  `  "name": "名前です。${tag}",`,
  "",
  `  "note": "開いてすぐ読めます。${tag}"`,
  "}",
];

test.each([
  ["Rendered", "a bare quote", "開いてすぐ読めます。", 'It "reads".'],
  ["Source", "a key translated", "note", "メモ"],
] as const)(
  "Given a JSON file of two runs in its %s view, when the second run's translation comes with %s and then the first's comes, then the second run alone shows as written, the first reads translated, and the user is told once why",
  async (view, _, prose, translation) => {
    const before = (await notices()).length;
    await show(twoRunsOf(view), 2);
    if (view === "Source") await after(() => choose(page, "Source"));
    await after(() => translate()?.click());
    settleResult(commandIdAt(2), { translations: [{ lineNumber: 1, prose, translation }] });
    await after(() => {});
    settleResult(commandIdAt(1), {
      translations: [
        { lineNumber: 2, prose: `名前です。${view}`, translation: `It's a name. ${view}` },
      ],
    });
    await after(() => {});
    expect([
      view === "Source" ? linesShown() : shown().pairs,
      (await notices()).slice(before),
    ]).toEqual([
      view === "Source"
        ? [
            "1{",
            `2  "name": "It's a name. ${view}",`,
            "3",
            `4  "note": "開いてすぐ読めます。${view}"`,
            "5}",
          ]
        : [
            ["name", `It's a name. ${view}`],
            ["note", `開いてすぐ読めます。${view}`],
          ],
      [
        {
          type: "info",
          title:
            "spot: the translation of lines 4-5 names this file's parts by other paths, so those lines show as written",
        },
      ],
    ]);
  },
);

test("Given a .json file with a comment, which isn't strict JSON, in Japanese, when the user turns translation on, then its run goes to be translated as source, and its lines show from the translation as a code file's, with no check of its paths", async () => {
  const lines = ["{", "  // 待ち受けるポートです。", '  "port": 8080', "}"];
  const before = (await notices()).length;
  await show(lines, 1);
  asked.length = 0;
  await after(() => translate()?.click());
  const sent = bodiesAsked();
  settleResult(commandIdAt(RUN), {
    translations: [
      { lineNumber: 2, prose: "待ち受けるポートです。", translation: "The port it listens on." },
    ],
  });
  await after(() => {});
  expect([sent, linesShown(), (await notices()).slice(before)]).toEqual([
    [
      {
        command: "translate",
        params: { text: lines.join("\n"), language: "en", form: "source" },
      },
    ],
    ["1{", "2  // The port it listens on.", '3  "port": 8080', "4}"],
    [],
  ]);
});
