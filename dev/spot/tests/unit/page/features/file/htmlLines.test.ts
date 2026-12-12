import { expect, test } from "bun:test";
import { partOf, spanOf } from "../../../../../src/features/file/htmlLines";
import { markedHtml } from "../../../../../../../plugins/spot/server/marks";

const LINES = [
  "<!DOCTYPE html>",
  "<html>",
  "<body>",
  "  <section>",
  "    <h1>Deck</h1>",
  "    <p>One</p>",
  "  </section>",
  "</body>",
  "</html>",
];
const DECK = `${LINES.join("\n")}\n`;

test("Given a slide picked, when its lines are read, then they run from its start tag to its end tag", () => {
  expect(partOf(LINES, DECK, ["4:3", "3:1", "2:1"])).toEqual({
    kind: "lines",
    range: { start: 4, end: 7 },
  });
});

test("Given a heading picked, when its lines are read, then it is its one line", () => {
  expect(partOf(LINES, DECK, ["5:5", "4:3"])).toEqual({
    kind: "lines",
    range: { start: 5, end: 5 },
  });
});

test("Given a mark that starts no element, when the lines are read, then those of the next mark that holds the part are", () => {
  expect(partOf(LINES, DECK, ["5:9", "4:3"])).toEqual({
    kind: "lines",
    range: { start: 4, end: 7 },
  });
});

test("Given no mark that starts an element, when the lines are read, then the part lies outside the source's elements", () => {
  expect(partOf(LINES, DECK, ["1:1", "9:9"])).toEqual({ kind: "outside" });
});

test("Given no marks, when the lines are read, then the part lies outside the source's elements", () => {
  expect(partOf(LINES, DECK, [])).toEqual({ kind: "outside" });
});

test("Given two lines added above the slide after the frame showed the deck, when a paragraph of the slide is picked there, then the file changed, though its slide's mark now starts another element", () => {
  const now = [...LINES.slice(0, 3), "<header>Draft</header>", "", ...LINES.slice(3)];
  expect(partOf(now, DECK, ["6:5", "4:3", "3:1", "2:1"])).toEqual({ kind: "changed" });
});

test("Given a line changed in place after the frame showed the deck, when a part is picked there, then the file changed", () => {
  const now = LINES.with(5, "    <p>Two</p>");
  expect(partOf(now, DECK, ["5:5"])).toEqual({ kind: "changed" });
});

test("Given a line added at the file's end after the frame showed the deck, when a part is picked there, then the file changed", () => {
  expect(partOf([...LINES, "<!-- end -->"], DECK, ["5:5"])).toEqual({ kind: "changed" });
});

test("Given a deck whose last line has no line ending, when a part is picked, then its lines are read", () => {
  expect(partOf(LINES, LINES.join("\n"), ["5:5"])).toEqual({
    kind: "lines",
    range: { start: 5, end: 5 },
  });
});

test("Given a paragraph that the next element's start tag ends, when its lines are read, then they end on the line before that tag", () => {
  const text = "<p>One\ntwo\n<div>b</div>";
  expect(partOf(text.split("\n"), text, ["1:1"])).toEqual({
    kind: "lines",
    range: { start: 1, end: 2 },
  });
});

test("Given an element in a template, when its lines are read, then they are its own", () => {
  const text = "<template>\n  <section>\n    a\n  </section>\n</template>";
  expect(partOf(text.split("\n"), text, ["2:3"])).toEqual({
    kind: "lines",
    range: { start: 2, end: 4 },
  });
});

test("Given a file whose lines end in CR LF, as spot's server marks it, when a part is picked by its mark, then its lines are those of its source", () => {
  const source = "<div>\r\n  <svg><g>x</g></svg>\r\n</div>\r\n";
  const mark = /<g data-spot-at="([^"]+)"/.exec(markedHtml(source, ""))?.[1] ?? "";
  // The page reads each line without its line ending.
  const lines = ["<div>", "  <svg><g>x</g></svg>", "</div>"];
  expect(partOf(lines, source, [mark])).toEqual({ kind: "lines", range: { start: 2, end: 2 } });
});

test("Given a few words selected within a heading, when the lines of the selection are read, then they are the heading's line", () => {
  expect(spanOf(LINES, DECK, ["5:5", "4:3"], ["5:5", "4:3"])).toEqual({
    kind: "lines",
    range: { start: 5, end: 5 },
  });
});

test("Given a selection from a heading into the paragraph below it, when its lines are read, then they run from the heading's line to the paragraph's", () => {
  expect(spanOf(LINES, DECK, ["5:5", "4:3"], ["6:5", "4:3"])).toEqual({
    kind: "lines",
    range: { start: 5, end: 6 },
  });
});

test("Given a selection from a heading into text of the slide that holds it, when its lines are read, then they are the slide's", () => {
  expect(spanOf(LINES, DECK, ["5:5", "4:3"], ["4:3"])).toEqual({
    kind: "lines",
    range: { start: 4, end: 7 },
  });
});

test("Given a selection that starts in text that no element of the source holds and ends in a paragraph, when its lines are read, then they are the paragraph's", () => {
  expect(spanOf(LINES, DECK, [], ["6:5", "4:3"])).toEqual({
    kind: "lines",
    range: { start: 6, end: 6 },
  });
});

test("Given a selection that starts in a heading and ends in text that no element of the source holds, when its lines are read, then they are the heading's", () => {
  expect(spanOf(LINES, DECK, ["5:5", "4:3"], [])).toEqual({
    kind: "lines",
    range: { start: 5, end: 5 },
  });
});

test("Given a selection of text that no element of the source holds, when its lines are read, then it lies outside the source's elements", () => {
  expect(spanOf(LINES, DECK, [], [])).toEqual({ kind: "outside" });
});

test("Given a line changed after the frame showed the deck, when a selection there is read, then the file changed", () => {
  const now = LINES.with(5, "    <p>Two</p>");
  expect(spanOf(now, DECK, ["5:5"], ["6:5"])).toEqual({ kind: "changed" });
});
