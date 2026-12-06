import { expect, test } from "bun:test";
import { linesOfPart } from "../../../../../src/features/file/htmlLines";
import { markedHtml } from "../../../../../../../plugins/spot/server/marks";

const DECK = [
  "<!DOCTYPE html>",
  "<html>",
  "<body>",
  "  <section>",
  "    <h1>Deck</h1>",
  "    <p>One</p>",
  "  </section>",
  "</body>",
  "</html>",
].join("\n");

test("Given a slide picked, when its lines are read, then they run from its start tag to its end tag", () => {
  expect(linesOfPart(DECK, ["4:3", "3:1", "2:1"])).toEqual({ start: 4, end: 7 });
});

test("Given a heading picked, when its lines are read, then it is its one line", () => {
  expect(linesOfPart(DECK, ["5:5", "4:3"])).toEqual({ start: 5, end: 5 });
});

test("Given a mark that starts no element, when the lines are read, then those of the next mark that holds the part are", () => {
  expect(linesOfPart(DECK, ["5:9", "4:3"])).toEqual({ start: 4, end: 7 });
});

test("Given no mark that starts an element, when the lines are read, then there are none", () => {
  expect(linesOfPart(DECK, ["1:1", "9:9"])).toBeUndefined();
});

test("Given no marks, when the lines are read, then there are none", () => {
  expect(linesOfPart(DECK, [])).toBeUndefined();
});

test("Given a paragraph that the next element's start tag ends, when its lines are read, then they end on the line before that tag", () => {
  expect(linesOfPart("<p>One\ntwo\n<div>b</div>", ["1:1"])).toEqual({ start: 1, end: 2 });
});

test("Given an element in a template, when its lines are read, then they are its own", () => {
  const text = "<template>\n  <section>\n    a\n  </section>\n</template>";
  expect(linesOfPart(text, ["2:3"])).toEqual({ start: 2, end: 4 });
});

test("Given a file whose lines end in CR LF, as spot's server marks it, when a part is picked by its mark, then its lines are those of its source", () => {
  const source = "<div>\r\n  <svg><g>x</g></svg>\r\n</div>\r\n";
  const mark = /<g data-spot-at="([^"]+)"/.exec(markedHtml(source, ""))?.[1] ?? "";
  // The page reads each line without its line ending.
  const text = source.split("\r\n").join("\n");
  expect(linesOfPart(text, [mark])).toEqual({ start: 2, end: 2 });
});
