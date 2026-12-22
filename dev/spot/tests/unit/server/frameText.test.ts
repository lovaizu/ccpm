// frameText.ts runs in the frame of an HTML file, so its cases run it in happy-dom's window, on a
// body as spot's server marks it, each start tag with its line and column.
import { beforeEach, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import {
  blockTextsIn,
  putTranslations,
  putWritten,
} from "../../../../../plugins/spot/server/frameText";
import { displayAsInBrowser } from "../displays";

GlobalRegistrator.register({ url: "http://127.0.0.1:7612/html/key/deck.html" });
displayAsInBrowser();

const DECK =
  '<section data-spot-at="1:1"><h1 data-spot-at="2:3">資料です</h1>' +
  '<p data-spot-at="3:3"><a href="#next" data-spot-at="3:6">次へ</a><strong>今すぐ</strong>進みます。</p></section>';

const TEXTS = ["資料です", '<a href="#next">次へ</a><strong>今すぐ</strong>進みます。'];

beforeEach(() => {
  document.body.innerHTML = DECK;
});

test("Given blocks of words, one holding a link and bold words, within a section, when the frame's texts are read, then each block's words are one text, its inline elements kept and spot's marks left out, in the document's order, and the section that holds them gives none", () => {
  expect(blockTextsIn(document.body)).toEqual(TEXTS);
});

test("Given a list, when the frame's texts are read, then each item is a text of its own", () => {
  document.body.innerHTML = "<ul><li>一つ目</li><li>二つ目</li></ul>";
  expect(blockTextsIn(document.body)).toEqual(["一つ目", "二つ目"]);
});

test("Given a block of spaces alone, a script, and a style, when the frame's texts are read, then there are none, as none of them is words that a reader reads", () => {
  document.body.innerHTML =
    '<p>  </p><script>const label = "文字";</script><style>p { color: red }</style>';
  expect(blockTextsIn(document.body)).toEqual([]);
});

test("Given a frame with no element, when its texts are read, then there are none", () => {
  document.body.innerHTML = "";
  expect(blockTextsIn(document.body)).toEqual([]);
});

test("Given the frame's texts, when a translation of one of them comes, then that block shows it, keeping its own mark, and the block that no translation names stays as written", () => {
  putTranslations(document.body, [
    { text: TEXTS[1] ?? "", translation: '<a href="#next">Next</a>, <strong>now</strong>.' },
  ]);
  expect(document.body.innerHTML).toBe(
    '<section data-spot-at="1:1"><h1 data-spot-at="2:3">資料です</h1>' +
      '<p data-spot-at="3:3"><a href="#next">Next</a>, <strong>now</strong>.</p></section>',
  );
});

test("Given the frame's texts translated, when they're put back as written, then the frame holds them as before, spot's marks among them", () => {
  putTranslations(document.body, [
    { text: TEXTS[0] ?? "", translation: "Slides" },
    { text: TEXTS[1] ?? "", translation: '<a href="#next">Next</a>, <strong>now</strong>.' },
  ]);
  putWritten(document.body);
  expect(document.body.innerHTML).toBe(DECK);
});

test("Given the frame's texts that no translation has reached yet, when they're put back as written, then the frame stays as it was, spot's marks among them", () => {
  putWritten(document.body);
  expect(document.body.innerHTML).toBe(DECK);
});

test("Given a list item whose words come before a list within it, when the frame's texts are read, then the item's own words are a text beside each item within", () => {
  document.body.innerHTML = "<ul><li>章\n<ul><li>節</li></ul></li></ul>";
  expect(blockTextsIn(document.body)).toEqual(["章", "節"]);
});

test("Given links that the file's styles lay out as cards, when the frame's texts are read, then each card is a text of its own", () => {
  document.body.innerHTML =
    '<div><a style="display: block">一枚目</a><a style="display: block">二枚目</a></div>';
  expect(blockTextsIn(document.body)).toEqual(["一枚目", "二枚目"]);
});

test("Given a block of figures alone, when the frame's texts are read, then there are none, as it holds no word to translate", () => {
  document.body.innerHTML = "<p>2026 / 12</p>";
  expect(blockTextsIn(document.body)).toEqual([]);
});

test("Given a link that holds an image and words, when the words are translated, then the image stays the same element, so that the browser loads nothing again", () => {
  document.body.innerHTML = '<p><a href="#next"><img alt="矢印">次へ</a></p>';
  const image = document.querySelector("img");
  putTranslations(document.body, [{ text: "次へ", translation: "Next" }]);
  expect([document.body.innerHTML, document.querySelector("img") === image]).toEqual([
    '<p><a href="#next"><img alt="矢印">Next</a></p>',
    true,
  ]);
});

test("Given words beside a button, when both are translated, then the button stays the same element, so that its press still does what the file's script does, and the spaces around it stay", () => {
  document.body.innerHTML = "<p>次は <button>進む</button> を押す</p>";
  const button = document.querySelector("button");
  putTranslations(document.body, [
    { text: "次は", translation: "Now press" },
    { text: "進む", translation: "Go" },
    { text: "を押す", translation: "to go on" },
  ]);
  expect([document.body.innerHTML, document.querySelector("button") === button]).toEqual([
    "<p>Now press <button>Go</button> to go on</p>",
    true,
  ]);
});

test("Given code in a block of its own, when the frame's texts are read, then there are none, as code stays as written", () => {
  document.body.innerHTML = "<pre><code>const label = 1;</code></pre>";
  expect(blockTextsIn(document.body)).toEqual([]);
});

test("Given a translation with no words, when it comes, then the block stays as written", () => {
  putTranslations(document.body, [{ text: TEXTS[0] ?? "", translation: "" }]);
  expect(document.body.innerHTML).toBe(DECK);
});

test("Given a translated block whose words the file's script then drew anew, when the texts are put back as written, then the script's words stay", () => {
  document.body.innerHTML = "<p>一枚目</p>";
  putTranslations(document.body, [{ text: "一枚目", translation: "First" }]);
  document.body.innerHTML = "<p>二枚目</p>";
  putWritten(document.body);
  expect(document.body.innerHTML).toBe("<p>二枚目</p>");
});
