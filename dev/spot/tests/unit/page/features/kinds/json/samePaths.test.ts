// TODO(rn@ccpm): task 003 builds samePaths.ts, and removes each test.failing here.
import { expect, test } from "bun:test";
import { hasSamePaths } from "../../../../../../src/features/kinds/json/samePaths";
import { valueOf } from "../../../../../../src/features/kinds/json/parse";

const WRITTEN = [
  "{",
  '  "name": "spot",',
  '  "notes": ["開いてすぐ読めます。", "訳せます。"],',
  '  "server": { "about": "ページを配ります。" }',
  "}",
].join("\n");

async function written(): Promise<NonNullable<Awaited<ReturnType<typeof valueOf>>>> {
  const value = await valueOf(WRITTEN);
  if (value === undefined) throw new Error("the case's JSON must read as strict JSON");
  return value;
}

test.failing(
  "Given a JSON file and its translation whose strings alone read otherwise, when their paths are compared, then they're the same",
  async () => {
    const translated = await valueOf(
      [
        "{",
        '  "name": "spot",',
        '  "notes": ["It reads as soon as it opens.", "It translates."],',
        '  "server": { "about": "It hands out the page." }',
        "}",
      ].join("\n"),
    );
    expect(hasSamePaths(await written(), translated)).toBe(true);
  },
);

test.failing(
  "Given a translation that translates a key, when its paths are compared with the file's, then they differ",
  async () => {
    const translated = await valueOf(
      [
        "{",
        '  "name": "spot",',
        '  "notes": ["It reads as soon as it opens.", "It translates."],',
        '  "server": { "説明": "It hands out the page." }',
        "}",
      ].join("\n"),
    );
    expect(hasSamePaths(await written(), translated)).toBe(false);
  },
);

test.failing(
  "Given a translation that splits a string of an array into two, when its paths are compared with the file's, then they differ",
  async () => {
    const translated = await valueOf(
      [
        "{",
        '  "name": "spot",',
        '  "notes": ["It reads", "as soon as it opens.", "It translates."],',
        '  "server": { "about": "It hands out the page." }',
        "}",
      ].join("\n"),
    );
    expect(hasSamePaths(await written(), translated)).toBe(false);
  },
);

test.failing(
  "Given a translation that holds the file's keys in another order, when its paths are compared with the file's, then they differ",
  async () => {
    const translated = await valueOf(
      [
        "{",
        '  "notes": ["It reads as soon as it opens.", "It translates."],',
        '  "name": "spot",',
        '  "server": { "about": "It hands out the page." }',
        "}",
      ].join("\n"),
    );
    expect(hasSamePaths(await written(), translated)).toBe(false);
  },
);

test.failing(
  "Given a translation that doesn't read as strict JSON, as a quote left open, when its paths are compared with the file's, then they differ",
  async () => {
    expect(hasSamePaths(await written(), await valueOf('{ "name": "spot }'))).toBe(false);
  },
);

test.failing(
  "Given a JSON file of one string and its translation, which name no part by a path, when their paths are compared, then they're the same",
  async () => {
    const value = await valueOf('"開いてすぐ読めます。"');
    if (value === undefined) throw new Error("the case's JSON must read as strict JSON");
    expect(hasSamePaths(value, await valueOf('"It reads as soon as it opens."'))).toBe(true);
  },
);
