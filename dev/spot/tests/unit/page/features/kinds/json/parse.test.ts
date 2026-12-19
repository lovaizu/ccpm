import { expect, test } from "bun:test";
import { valueOf } from "../../../../../../src/features/kinds/json/parse";

const at = (start: number, end = start) => ({ start, end });

test.failing(
  "Given a JSON file of an object that holds a string, an array, and an object, when it is read, then each value comes with its key and the lines from the key to the value's end",
  async () => {
    const text = [
      "{",
      '  "name": "spot",',
      '  "tags": ["a", "b"],',
      '  "server": {',
      '    "port": 8080',
      "  }",
      "}",
    ].join("\n");
    expect(await valueOf(text)).toEqual({
      type: "object",
      linesFrom1: at(1, 7),
      entries: [
        {
          key: "name",
          linesFrom1: at(2),
          value: { type: "string", text: "spot", linesFrom1: at(2) },
        },
        {
          key: "tags",
          linesFrom1: at(3),
          value: {
            type: "array",
            linesFrom1: at(3),
            items: [
              { type: "string", text: "a", linesFrom1: at(3) },
              { type: "string", text: "b", linesFrom1: at(3) },
            ],
          },
        },
        {
          key: "server",
          linesFrom1: at(4, 6),
          value: {
            type: "object",
            linesFrom1: at(4, 6),
            entries: [
              {
                key: "port",
                linesFrom1: at(5),
                value: { type: "number", text: "8080", linesFrom1: at(5) },
              },
            ],
          },
        },
      ],
    });
  },
);

test.failing(
  "Given a JSON array of each other kind of value, when it is read, then a number, true, false, and null read as the file writes them, and a string by its value",
  async () => {
    const text = '[1.50, 1e3, -0, true, false, null, "caf\\u00e9 \\"x\\"\\n"]';
    expect(await valueOf(text)).toEqual({
      type: "array",
      linesFrom1: at(1),
      items: [
        { type: "number", text: "1.50", linesFrom1: at(1) },
        { type: "number", text: "1e3", linesFrom1: at(1) },
        { type: "number", text: "-0", linesFrom1: at(1) },
        { type: "boolean", text: "true", linesFrom1: at(1) },
        { type: "boolean", text: "false", linesFrom1: at(1) },
        { type: "null", text: "null", linesFrom1: at(1) },
        { type: "string", text: 'café "x"\n', linesFrom1: at(1) },
      ],
    });
  },
);

test.failing(
  "Given a JSON file of one number, when it is read, then it is that number on its line",
  async () => {
    expect(await valueOf("\n42\n")).toEqual({ type: "number", text: "42", linesFrom1: at(2) });
  },
);

test.failing(
  "Given an empty object and an empty array, when each is read, then each holds nothing",
  async () => {
    expect(await Promise.all([valueOf("{}"), valueOf("[\n]")])).toEqual([
      { type: "object", entries: [], linesFrom1: at(1) },
      { type: "array", items: [], linesFrom1: at(1, 2) },
    ]);
  },
);

test.failing(
  "Given an object that names one key twice, when it is read, then both entries come in the file's order, as the file writes both",
  async () => {
    expect(await valueOf('{\n"a": 1,\n"a": 2\n}')).toEqual({
      type: "object",
      linesFrom1: at(1, 4),
      entries: [
        { key: "a", linesFrom1: at(2), value: { type: "number", text: "1", linesFrom1: at(2) } },
        { key: "a", linesFrom1: at(3), value: { type: "number", text: "2", linesFrom1: at(3) } },
      ],
    });
  },
);

test.failing(
  "Given a JSON file whose lines end in CR LF, when it is read, then its lines count as the file's",
  async () => {
    expect(await valueOf('{\r\n  "a": [\r\n    1\r\n  ]\r\n}\r\n')).toEqual({
      type: "object",
      linesFrom1: at(1, 5),
      entries: [
        {
          key: "a",
          linesFrom1: at(2, 4),
          value: {
            type: "array",
            linesFrom1: at(2, 4),
            items: [{ type: "number", text: "1", linesFrom1: at(3) }],
          },
        },
      ],
    });
  },
);

test.failing.each([
  ["a comment", '{\n  // the port\n  "port": 8080\n}'],
  ["a comma after the last value", '{"port": 8080,}'],
  ["a string in single quotes", "{'port': 8080}"],
  ["a key with no quotes", "{port: 8080}"],
  ["YAML", "port: 8080"],
  ["two values", "{} {}"],
  ["no value", ""],
  ["a value cut off", '{"port": '],
])(
  "Given a .json file of %s, which isn't strict JSON, when it is read, then it is no value",
  async (_given, text) => {
    expect(await valueOf(text)).toBeUndefined();
  },
);
