import { expect, test } from "bun:test";
import { itemReader } from "../../../../../plugins/spot/hooks/items";

test("Given a reply whose texts hold braces, quotes, and backslashes, when it comes a character at a time, then each item is given whole", () => {
  const items = [{ text: 'It says "}" from C:\\' }, { text: "{ }" }];
  const itemsEndedBy = itemReader();
  expect([...JSON.stringify({ blocks: items })].flatMap((char) => itemsEndedBy(char))).toEqual(
    items,
  );
});

test("Given a reply that comes in one piece, when it's read, then all its items are given at once", () => {
  expect(itemReader()('{"blocks":[{"id":0},{"id":1}]}')).toEqual([{ id: 0 }, { id: 1 }]);
});

test("Given a reply with an item that holds an object, when it's read, then the item is given whole", () => {
  expect(itemReader()('{"blocks":[{"id":{"at":0}}]}')).toEqual([{ id: { at: 0 } }]);
});

test("Given a reply with an item that is no JSON, when it's read, then its text is given, for the check of its shape to refuse", () => {
  expect(itemReader()('{"blocks":[{id}]}')).toEqual(["{id}"]);
});
