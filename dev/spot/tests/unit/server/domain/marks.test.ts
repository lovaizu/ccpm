import { expect, test } from "bun:test";
import { markedHtml } from "../../../../../../plugins/spot/server/domain/marks";

const SCRIPT = "<script>picker</script>";

test("Given elements on several lines, when the file is marked, then each start tag carries the line and column of its <, each counted from 1", () => {
  expect(markedHtml("<section>\n  <h1>Deck</h1>\n</section>\n", SCRIPT)).toBe(
    `${SCRIPT}<section data-spot-at="1:1">\n  <h1 data-spot-at="2:3">Deck</h1>\n</section>\n`,
  );
});

test("Given two elements on one line, when the file is marked, then each carries a column of its own", () => {
  expect(markedHtml("<p>a <b>b</b></p>", SCRIPT)).toBe(
    `${SCRIPT}<p data-spot-at="1:1">a <b data-spot-at="1:6">b</b></p>`,
  );
});

test("Given lines that end in CR LF, when the file is marked, then each CR LF counts as one line ending", () => {
  expect(markedHtml("<p>a</p>\r\n<p>b</p>", SCRIPT)).toBe(
    `${SCRIPT}<p data-spot-at="1:1">a</p>\r\n<p data-spot-at="2:1">b</p>`,
  );
});

test("Given an element with attributes, when the file is marked, then the mark goes right after its name and the attributes stay as they are", () => {
  expect(markedHtml('<img\nsrc="a.png" alt=x>', SCRIPT)).toBe(
    `${SCRIPT}<img data-spot-at="1:1"\nsrc="a.png" alt=x>`,
  );
});

test("Given an attribute value that holds a tag, when the file is marked, then the tag in the value gains no mark", () => {
  expect(markedHtml("<div title='<b>' class=\"<i>\"><b>x</b></div>", SCRIPT)).toBe(
    `${SCRIPT}<div data-spot-at="1:1" title='<b>' class="<i>"><b data-spot-at="1:30">x</b></div>`,
  );
});

test("Given an attribute value whose quote never closes, when the file is marked, then the rest of the file is that value", () => {
  expect(markedHtml('<div title="<b>x</b>', SCRIPT)).toBe(
    `${SCRIPT}<div data-spot-at="1:1" title="<b>x</b>`,
  );
});

test("Given a start tag that the file ends in, when the file is marked, then it carries its mark", () => {
  expect(markedHtml("<p>a</p><div", SCRIPT)).toBe(
    `${SCRIPT}<p data-spot-at="1:1">a</p><div data-spot-at="1:9"`,
  );
});

test("Given a self-closing tag, when the file is marked, then the mark goes before its slash", () => {
  expect(markedHtml("<br/>", SCRIPT)).toBe(`${SCRIPT}<br data-spot-at="1:1"/>`);
});

test("Given a comment that holds a tag, when the file is marked, then the tag in the comment gains no mark", () => {
  expect(markedHtml("<!-- <p>old</p> --><p>new</p>", SCRIPT)).toBe(
    `${SCRIPT}<!-- <p>old</p> --><p data-spot-at="1:20">new</p>`,
  );
});

test("Given an empty comment written <!-->, when the file is marked, then the comment ends there", () => {
  expect(markedHtml("<!--><p>a</p>", SCRIPT)).toBe(`${SCRIPT}<!--><p data-spot-at="1:6">a</p>`);
});

test("Given a comment that never closes, when the file is marked, then the rest of the file gains no mark", () => {
  expect(markedHtml("<p>a</p><!-- <p>b</p>", SCRIPT)).toBe(
    `${SCRIPT}<p data-spot-at="1:1">a</p><!-- <p>b</p>`,
  );
});

test("Given a script whose code holds a tag, when the file is marked, then the tag in the code gains no mark, and the element after the script does", () => {
  expect(markedHtml('<script>s = "<p>";</script><p>a</p>', SCRIPT)).toBe(
    `${SCRIPT}<script data-spot-at="1:1">s = "<p>";</script><p data-spot-at="1:28">a</p>`,
  );
});

test("Given a style whose end tag is in capitals, when the file is marked, then the text before the end tag gains no mark", () => {
  expect(markedHtml("<style>a::after { content: '<b>' }</STYLE ><b>b</b>", SCRIPT)).toBe(
    `${SCRIPT}<style data-spot-at="1:1">a::after { content: '<b>' }</STYLE ><b data-spot-at="1:44">b</b>`,
  );
});

test("Given a script that never closes, when the file is marked, then the rest of the file gains no mark", () => {
  expect(markedHtml("<script>if (a <b) {}", SCRIPT)).toBe(
    `${SCRIPT}<script data-spot-at="1:1">if (a <b) {}`,
  );
});

test("Given a plaintext element, when the file is marked, then the rest of the file gains no mark", () => {
  expect(markedHtml("<plaintext><p>a</p>", SCRIPT)).toBe(
    `${SCRIPT}<plaintext data-spot-at="1:1"><p>a</p>`,
  );
});

test("Given a CDATA section that holds a tag, when the file is marked, then the tag in the section gains no mark", () => {
  expect(markedHtml("<svg><![CDATA[<g>]]><g/></svg>", SCRIPT)).toBe(
    `${SCRIPT}<svg data-spot-at="1:1"><![CDATA[<g>]]><g data-spot-at="1:21"/></svg>`,
  );
});

test("Given a < that starts no tag, when the file is marked, then it stays as text", () => {
  expect(markedHtml("<p>1 < 2</p>", SCRIPT)).toBe(`${SCRIPT}<p data-spot-at="1:1">1 < 2</p>`);
});

test("Given a doctype, when the file is marked, then the script goes right after it", () => {
  expect(markedHtml("<!DOCTYPE html>\n<p>a</p>", SCRIPT)).toBe(
    `<!DOCTYPE html>${SCRIPT}\n<p data-spot-at="2:1">a</p>`,
  );
});

test("Given a comment before the doctype, when the file is marked, then the script goes after the doctype", () => {
  expect(markedHtml("<!-- deck -->\n<!doctype html><p>a</p>", SCRIPT)).toBe(
    `<!-- deck -->\n<!doctype html>${SCRIPT}<p data-spot-at="2:16">a</p>`,
  );
});

test("Given a doctype after the first element, when the file is marked, then the script goes at the start", () => {
  expect(markedHtml("<p>a</p><!DOCTYPE html>", SCRIPT)).toBe(
    `${SCRIPT}<p data-spot-at="1:1">a</p><!DOCTYPE html>`,
  );
});

test("Given a file of text with no tag, when the file is marked, then the script goes at the start and the text stays as it is", () => {
  expect(markedHtml("Deck\n", SCRIPT)).toBe(`${SCRIPT}Deck\n`);
});
