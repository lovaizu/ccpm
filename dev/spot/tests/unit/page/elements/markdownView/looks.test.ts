import { expect, test } from "bun:test";
import { classOf } from "../../../../../src/elements/markdownView/looks";

const ENDS = "[&>:last-child]:mb-0 [&>:last-child>:last-child>:last-child]:mb-0";

test("Given a paragraph in each look, when its classes are asked, then it takes the room of a block of that look", () => {
  expect([classOf("p", "document"), classOf("p", "compact")]).toEqual(["mb-4", "mb-2"]);
});

test("Given a quote in a document, when its classes are asked, then it takes the shared look, then the block's room", () => {
  expect(classOf("blockquote", "document")).toBe(
    `border-l-4 border-rule pl-4 text-ink-muted ${ENDS} mb-4`,
  );
});

test("Given a first-level heading in each look, when its classes are asked, then it takes that look's", () => {
  expect([classOf("h1", "document"), classOf("h1", "compact")]).toEqual([
    "mt-6 mb-4 border-b border-rule pb-2 text-heading-1 font-semibold",
    "mt-3 mb-2 text-title font-semibold",
  ]);
});

test("Given a deep heading of a document, when its classes are asked, then it takes one size between the text's and the third level's, in the text's color", () => {
  expect(classOf("h.deep", "document")).toBe("mt-6 mb-4 text-heading-deep font-semibold");
});

test("Given a footnotes' section in a document, when its classes are asked, then it takes the shared look and the document's room", () => {
  expect(classOf("section", "document")).toBe(
    "border-t border-rule pt-4 text-small text-ink-muted mt-8",
  );
});

test("Given a kind with no look of its own, when its classes are asked, then there are none", () => {
  expect(classOf("span", "compact")).toBe("");
});

test("Given added words of a diff, when their classes are asked, then code among them drops its own ground, so that it shows on theirs", () => {
  expect(classOf("ins.change", "document")).toContain("[&_code]:bg-transparent");
});

test("Given a list in a document, when its classes are asked, then a JSON document's indents only as far as its bullet needs, while a Markdown one keeps its indent", () => {
  expect([classOf("ul.json", "document"), classOf("ul", "document")]).toEqual([
    "list-disc pl-5 mb-4",
    "list-disc pl-8 mb-4",
  ]);
});
