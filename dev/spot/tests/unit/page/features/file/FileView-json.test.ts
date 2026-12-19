import "../../browser";
import { afterEach, expect, test } from "bun:test";
import { after, choose } from "../../mount";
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

async function show(lines: string[]): Promise<void> {
  page = await showFile(PATH, lines);
}

const textsOf = (selector: string) =>
  [...(page?.querySelectorAll(selector) ?? [])].map((each) => each.textContent);

function shown() {
  return {
    headings: textsOf("h1, h2, h3, h4, h5, h6"),
    pairs: [...(page?.querySelectorAll("dt") ?? [])].map((name) => [
      name.textContent,
      name.nextElementSibling?.textContent,
    ]),
    columns: textsOf("th"),
    cells: textsOf("td"),
    items: textsOf("li"),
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

test.failing(
  "Given a JSON file of a pair, a nested object, an array of objects of one shape, an array of strings, and a long string, when the page shows it, then it reads as a document: a pair, a heading with its pair, a table, a list, and a paragraph, with the switch to its source",
  async () => {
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
  },
);

test.failing(
  "Given a JSON file shown as a document, when the user picks the value of a pair, then the comment form opens on its line and its path in the JSON",
  async () => {
    await show(DOCUMENT);
    await pickText("dd", "8080");
    expect(form()).toBe("Comment on line 4, server.port");
  },
);

test.failing(
  "Given a JSON file shown as a document, when the user picks a cell of its table, then the comment form opens on the cell's line and its path in the JSON",
  async () => {
    await show(DOCUMENT);
    await pickText("td", "guest");
    expect(form()).toBe("Comment on line 8, users[1].role");
  },
);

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

test.failing(
  "Given a JSON file shown as a document, when the user selects a word in a cell of its table, then the comment form opens on the cell's line and its path in the JSON, as a pick of the cell does",
  async () => {
    await show(DOCUMENT);
    await selectWords("guest", 0, 3);
    expect(form()).toBe("Comment on line 8, users[1].role");
  },
);

test.failing(
  "Given a JSON file shown as a document, when the user picks the heading of a nested object, then the comment form opens on the object's lines and its path",
  async () => {
    await show(DOCUMENT);
    await pickText("h1, h2, h3, h4, h5, h6", "server");
    expect(form()).toBe("Comment on lines 3-5, server");
  },
);

test.failing(
  "Given a JSON file shown as a document, when the user chooses Source, then its lines show as written",
  async () => {
    await show(DOCUMENT);
    await after(() => choose(page, "Source"));
    expect([shown().headings, textsOf("[data-line]").length]).toEqual([[], DOCUMENT.length]);
  },
);

test.failing(
  "Given a .json file with a comment, which isn't strict JSON, when the page shows it, then its lines show as code, with no switch of the view, as before",
  async () => {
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
  },
);

test.failing(
  "Given a JSON file shown as a document, when Claude Code's edit leaves it with a comma after its last value, then it shows as code, with no switch of the view",
  async () => {
    await show(['{"port": 8080}']);
    await changeFile(PATH, ['{"port": 8080,}']);
    expect([shown().pairs, shown().switch, textsOf("[data-line]")]).toEqual([
      [],
      false,
      ['1{"port": 8080,}'],
    ]);
  },
);
