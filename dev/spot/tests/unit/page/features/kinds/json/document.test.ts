import { expect, test } from "bun:test";
import { type Part, partsOf, placesOf } from "../../../../../../src/features/kinds/json/document";
import { valueOf } from "../../../../../../src/features/kinds/json/parse";

// Each case reads its JSON as the kind reads a file, so that a part's lines are the file's.
async function partsFrom(lines: string[]): Promise<Part[]> {
  const value = await valueOf(lines.join("\n"));
  if (value === undefined) throw new Error("the case's JSON isn't strict JSON");
  return partsOf(value);
}

const at = (start: number, end = start) => ({ start, end });

const LONG = "x".repeat(81);

test("Given an object of short scalars at the file's top, when its parts are made, then each is a name–value pair on its path and lines", async () => {
  expect(
    await partsFrom(["{", '  "name": "spot",', '  "port": 8080,', '  "on": null', "}"]),
  ).toEqual([
    {
      type: "pair",
      path: "name",
      linesFrom1: at(2),
      name: "name",
      value: { type: "string", text: "spot", linesFrom1: at(2) },
    },
    {
      type: "pair",
      path: "port",
      linesFrom1: at(3),
      name: "port",
      value: { type: "number", text: "8080", linesFrom1: at(3) },
    },
    {
      type: "pair",
      path: "on",
      linesFrom1: at(4),
      name: "on",
      value: { type: "null", text: "null", linesFrom1: at(4) },
    },
  ]);
});

test("Given objects nested two deep, when their parts are made, then each is a heading one deeper than the one that holds it, with its pairs", async () => {
  expect(
    await partsFrom([
      "{",
      '  "server": {',
      '    "tls": {',
      '      "on": true',
      "    }",
      "  }",
      "}",
    ]),
  ).toEqual([
    {
      type: "heading",
      path: "server",
      linesFrom1: at(2, 6),
      depth: 1,
      name: "server",
      parts: [
        {
          type: "heading",
          path: "server.tls",
          linesFrom1: at(3, 5),
          depth: 2,
          name: "tls",
          parts: [
            {
              type: "pair",
              path: "server.tls.on",
              linesFrom1: at(4),
              name: "on",
              value: { type: "boolean", text: "true", linesFrom1: at(4) },
            },
          ],
        },
      ],
    },
  ]);
});

test("Given objects nested seven deep, when their parts are made, then each is a heading one deeper than the one that holds it, the seventh too", async () => {
  const heading = (path: string, depth: number, parts: Part[]): Part => ({
    type: "heading",
    path,
    linesFrom1: at(1),
    depth,
    name: path.slice(path.lastIndexOf(".") + 1),
    parts,
  });
  expect(await partsFrom(['{"a": {"b": {"c": {"d": {"e": {"f": {"g": {"h": 1}}}}}}}}'])).toEqual([
    heading("a", 1, [
      heading("a.b", 2, [
        heading("a.b.c", 3, [
          heading("a.b.c.d", 4, [
            heading("a.b.c.d.e", 5, [
              heading("a.b.c.d.e.f", 6, [
                heading("a.b.c.d.e.f.g", 7, [
                  {
                    type: "pair",
                    path: "a.b.c.d.e.f.g.h",
                    linesFrom1: at(1),
                    name: "h",
                    value: { type: "number", text: "1", linesFrom1: at(1) },
                  },
                ]),
              ]),
            ]),
          ]),
        ]),
      ]),
    ]),
  ]);
});

test("Given an object whose pairs follow a nested object in the file, when its parts are made, then its pairs come first and its headings after, each in the file's order", async () => {
  const parts = await partsFrom([
    "{",
    '  "name": "spot",',
    '  "scripts": {',
    '    "build": "vite"',
    "  },",
    `  "notes": "${LONG}",`,
    '  "license": "MIT",',
    '  "author": "Ann"',
    "}",
  ]);
  expect(parts.map((part) => part.path)).toEqual(["name", "license", "author", "scripts", "notes"]);
});

test("Given a string of 80 characters and one of 81, when their parts are made, then the first is a pair, and the second a heading over its paragraph", async () => {
  const eighty = "x".repeat(80);
  expect(await partsFrom(["{", `  "short": "${eighty}",`, `  "long": "${LONG}"`, "}"])).toEqual([
    {
      type: "pair",
      path: "short",
      linesFrom1: at(2),
      name: "short",
      value: { type: "string", text: eighty, linesFrom1: at(2) },
    },
    {
      type: "heading",
      path: "long",
      linesFrom1: at(3),
      depth: 1,
      name: "long",
      parts: [{ type: "paragraph", path: "long", linesFrom1: at(3), text: LONG }],
    },
  ]);
});

test("Given a short string that holds a line break, when its parts are made, then it is a heading over its paragraph", async () => {
  expect(await partsFrom(['{"note": "one\\ntwo"}'])).toEqual([
    {
      type: "heading",
      path: "note",
      linesFrom1: at(1),
      depth: 1,
      name: "note",
      parts: [{ type: "paragraph", path: "note", linesFrom1: at(1), text: "one\ntwo" }],
    },
  ]);
});

test("Given an array of objects of one shape, their keys in another order in one of them, when its parts are made, then it is a table under its heading, its columns the first object's keys, each row and cell on its path", async () => {
  expect(
    await partsFrom([
      "{",
      '  "users": [',
      '    { "name": "Ann", "age": 30 },',
      '    { "age": 41, "name": "Bo" }',
      "  ]",
      "}",
    ]),
  ).toEqual([
    {
      type: "heading",
      path: "users",
      linesFrom1: at(2, 5),
      depth: 1,
      name: "users",
      parts: [
        {
          type: "table",
          path: "users",
          linesFrom1: at(2, 5),
          columns: ["name", "age"],
          rows: [
            {
              path: "users[0]",
              linesFrom1: at(3),
              cells: [
                {
                  path: "users[0].name",
                  linesFrom1: at(3),
                  value: { type: "string", text: "Ann", linesFrom1: at(3) },
                },
                {
                  path: "users[0].age",
                  linesFrom1: at(3),
                  value: { type: "number", text: "30", linesFrom1: at(3) },
                },
              ],
            },
            {
              path: "users[1]",
              linesFrom1: at(4),
              cells: [
                {
                  path: "users[1].name",
                  linesFrom1: at(4),
                  value: { type: "string", text: "Bo", linesFrom1: at(4) },
                },
                {
                  path: "users[1].age",
                  linesFrom1: at(4),
                  value: { type: "number", text: "41", linesFrom1: at(4) },
                },
              ],
            },
          ],
        },
      ],
    },
  ]);
});

test("Given an array of one object of scalars at the file's top, when its parts are made, then it is a table of one row, on no path of its own", async () => {
  expect(await partsFrom(['[{"id": 1}]'])).toEqual([
    {
      type: "table",
      linesFrom1: at(1),
      columns: ["id"],
      rows: [
        {
          path: "[0]",
          linesFrom1: at(1),
          cells: [
            {
              path: "[0].id",
              linesFrom1: at(1),
              value: { type: "number", text: "1", linesFrom1: at(1) },
            },
          ],
        },
      ],
    },
  ]);
});

test("Given an array of objects whose keys differ, when its parts are made, then it is a list whose items hold their pairs", async () => {
  expect(await partsFrom(['[{"a": 1},', '{"b": 2}]'])).toEqual([
    {
      type: "list",
      linesFrom1: at(1, 2),
      items: [
        {
          path: "[0]",
          linesFrom1: at(1),
          parts: [
            {
              type: "pair",
              path: "[0].a",
              linesFrom1: at(1),
              name: "a",
              value: { type: "number", text: "1", linesFrom1: at(1) },
            },
          ],
        },
        {
          path: "[1]",
          linesFrom1: at(2),
          parts: [
            {
              type: "pair",
              path: "[1].b",
              linesFrom1: at(2),
              name: "b",
              value: { type: "number", text: "2", linesFrom1: at(2) },
            },
          ],
        },
      ],
    },
  ]);
});

test("Given an array of objects whose second holds a key more than the first, when its parts are made, then it is a list, not a table", async () => {
  const pair = (path: string, name: string, text: string): Part => ({
    type: "pair",
    path,
    linesFrom1: at(1),
    name,
    value: { type: "number", text, linesFrom1: at(1) },
  });
  expect(await partsFrom(['[{"a": 1}, {"a": 2, "b": 3}]'])).toEqual([
    {
      type: "list",
      linesFrom1: at(1),
      items: [
        { path: "[0]", linesFrom1: at(1), parts: [pair("[0].a", "a", "1")] },
        {
          path: "[1]",
          linesFrom1: at(1),
          parts: [pair("[1].a", "a", "2"), pair("[1].b", "b", "3")],
        },
      ],
    },
  ]);
});

test("Given an array of objects of one shape that holds an object in a cell, when its parts are made, then it is a list, and the inner object a heading one deeper than the list's", async () => {
  expect(await partsFrom(['{"runs": [{"by": {"id": 1}}]}'])).toEqual([
    {
      type: "heading",
      path: "runs",
      linesFrom1: at(1),
      depth: 1,
      name: "runs",
      parts: [
        {
          type: "list",
          path: "runs",
          linesFrom1: at(1),
          items: [
            {
              path: "runs[0]",
              linesFrom1: at(1),
              parts: [
                {
                  type: "heading",
                  path: "runs[0].by",
                  linesFrom1: at(1),
                  depth: 2,
                  name: "by",
                  parts: [
                    {
                      type: "pair",
                      path: "runs[0].by.id",
                      linesFrom1: at(1),
                      name: "id",
                      value: { type: "number", text: "1", linesFrom1: at(1) },
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ]);
});

test("Given an array of a short string, a long one, and an array, when its parts are made, then a list whose items hold a value, a paragraph, and a list", async () => {
  expect(await partsFrom(["[", '  "a",', `  "${LONG}",`, "  [true]", "]"])).toEqual([
    {
      type: "list",
      linesFrom1: at(1, 5),
      items: [
        {
          path: "[0]",
          linesFrom1: at(2),
          parts: [
            {
              type: "value",
              path: "[0]",
              linesFrom1: at(2),
              value: { type: "string", text: "a", linesFrom1: at(2) },
            },
          ],
        },
        {
          path: "[1]",
          linesFrom1: at(3),
          parts: [{ type: "paragraph", path: "[1]", linesFrom1: at(3), text: LONG }],
        },
        {
          path: "[2]",
          linesFrom1: at(4),
          parts: [
            {
              type: "list",
              path: "[2]",
              linesFrom1: at(4),
              items: [
                {
                  path: "[2][0]",
                  linesFrom1: at(4),
                  parts: [
                    {
                      type: "value",
                      path: "[2][0]",
                      linesFrom1: at(4),
                      value: { type: "boolean", text: "true", linesFrom1: at(4) },
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ]);
});

test("Given an empty object and an empty array under keys, when their parts are made, then each is a name–value pair whose value reads as JSON writes it", async () => {
  expect(await partsFrom(['{"a": {},', '"b": []}'])).toEqual([
    {
      type: "pair",
      path: "a",
      linesFrom1: at(1),
      name: "a",
      value: { type: "object", text: "{}", linesFrom1: at(1) },
    },
    {
      type: "pair",
      path: "b",
      linesFrom1: at(2),
      name: "b",
      value: { type: "array", text: "[]", linesFrom1: at(2) },
    },
  ]);
});

test("Given an array of an empty object and an empty array, when its parts are made, then a list whose items each hold a value that reads as JSON writes it", async () => {
  expect(await partsFrom(["[{}, []]"])).toEqual([
    {
      type: "list",
      linesFrom1: at(1),
      items: [
        {
          path: "[0]",
          linesFrom1: at(1),
          parts: [
            {
              type: "value",
              path: "[0]",
              linesFrom1: at(1),
              value: { type: "object", text: "{}", linesFrom1: at(1) },
            },
          ],
        },
        {
          path: "[1]",
          linesFrom1: at(1),
          parts: [
            {
              type: "value",
              path: "[1]",
              linesFrom1: at(1),
              value: { type: "array", text: "[]", linesFrom1: at(1) },
            },
          ],
        },
      ],
    },
  ]);
});

test.each<[string, string[], Part[]]>([
  [
    "an empty object",
    ["{}"],
    [
      {
        type: "value",
        linesFrom1: at(1),
        value: { type: "object", text: "{}", linesFrom1: at(1) },
      },
    ],
  ],
  [
    "an empty array",
    ["[]"],
    [{ type: "value", linesFrom1: at(1), value: { type: "array", text: "[]", linesFrom1: at(1) } }],
  ],
  [
    "a number",
    ["42"],
    [
      {
        type: "value",
        linesFrom1: at(1),
        value: { type: "number", text: "42", linesFrom1: at(1) },
      },
    ],
  ],
  ["a long string", [`"${LONG}"`], [{ type: "paragraph", linesFrom1: at(1), text: LONG }]],
])(
  "Given a file whose whole value is %s, when its parts are made, then they're on no path, as the file's lines name it",
  async (_given, lines, parts) => {
    expect(await partsFrom(lines)).toEqual(parts);
  },
);

test("Given the parts of a heading over a pair, a table, a list, and a pair that shows before them, when their places are listed, then each part, row, cell, and item, in the file's order, at its first line", async () => {
  const parts = await partsFrom([
    "{",
    '  "server": {',
    '    "port": 1',
    "  },",
    '  "users": [{ "id": 1 }],',
    '  "tags": [',
    '    "a"',
    "  ],",
    '  "license": "MIT"',
    "}",
  ]);
  expect(placesOf(parts)).toEqual([
    { lines: at(2, 4), atFrom1: 2 },
    { lines: at(3), atFrom1: 3 },
    { lines: at(5), atFrom1: 5 },
    { lines: at(5), atFrom1: 5 },
    { lines: at(5), atFrom1: 5 },
    { lines: at(5), atFrom1: 5 },
    { lines: at(6, 8), atFrom1: 6 },
    { lines: at(6, 8), atFrom1: 6 },
    { lines: at(7), atFrom1: 7 },
    { lines: at(7), atFrom1: 7 },
    { lines: at(9), atFrom1: 9 },
  ]);
});

test("Given no parts, when their places are listed, then there are none", () => {
  expect(placesOf([])).toEqual([]);
});
