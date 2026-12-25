// frameText.ts runs in the frame of an HTML file, so its cases run it in happy-dom's window, on a
// body as spot's server marks it, each start tag with its line and column.
import { beforeEach, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import * as v from "valibot";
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

const textsIn = () => blockTextsIn(document.body).map(({ text }) => text);

const TEXTS = ["資料です", '<a href="#next">次へ</a><strong>今すぐ</strong>進みます。'];

beforeEach(() => {
  putWritten();
  document.body.innerHTML = DECK;
});

test("Given blocks of words, one holding a link and bold words, within a section, when the frame's texts are read, then each block's words are one text, its inline elements kept and spot's marks left out, in the document's order, and the section that holds them gives none", () => {
  expect(textsIn()).toEqual(TEXTS);
});

test("Given a heading that holds bold words, and a paragraph, when the frame's texts are read, then the heading goes with its level, and the paragraph with none", () => {
  document.body.innerHTML = "<h2>章の<b>題</b></h2><p>本文です。</p>";
  expect(blockTextsIn(document.body)).toEqual([
    { text: "章の<b>題</b>", headingLevel: 2 },
    { text: "本文です。" },
  ]);
});

test("Given a heading that a line break parts within bold words, when the frame's texts are read, then each line is a text of its own, with the heading's level", () => {
  document.body.innerHTML = "<h1><b>一行目<br>二行目</b></h1>";
  expect(blockTextsIn(document.body)).toEqual([
    { text: "一行目", headingLevel: 1 },
    { text: "二行目", headingLevel: 1 },
  ]);
});

test("Given a paragraph that line breaks part, when its lines are translated, then each break stands where it stood", () => {
  document.body.innerHTML = "<p>一行目<br><br>三行目</p>";
  putTranslations(document.body, [
    { text: "一行目", translation: "One" },
    { text: "三行目", translation: "Three" },
  ]);
  expect(document.body.innerHTML).toBe("<p>One<br><br>Three</p>");
});

test("Given a list, when the frame's texts are read, then each item is a text of its own", () => {
  document.body.innerHTML = "<ul><li>一つ目</li><li>二つ目</li></ul>";
  expect(textsIn()).toEqual(["一つ目", "二つ目"]);
});

test("Given a block of spaces alone, a script, and a style, when the frame's texts are read, then there are none, as none of them is words that a reader reads", () => {
  document.body.innerHTML =
    '<p>  </p><script>const label = "文字";</script><style>p { color: red }</style>';
  expect(textsIn()).toEqual([]);
});

test("Given a frame with no element, when its texts are read, then there are none", () => {
  document.body.innerHTML = "";
  expect(textsIn()).toEqual([]);
});

test("Given the frame's texts, when a translation of one of them comes, then that block shows it, each element keeping its own mark, and the block that no translation names stays as written", () => {
  putTranslations(document.body, [
    { text: TEXTS[1] ?? "", translation: '<a href="#next">Next</a>, <strong>now</strong>.' },
  ]);
  expect(document.body.innerHTML).toBe(
    '<section data-spot-at="1:1"><h1 data-spot-at="2:3">資料です</h1>' +
      '<p data-spot-at="3:3"><a href="#next" data-spot-at="3:6">Next</a>, <strong>now</strong>.</p></section>',
  );
});

test("Given the frame's texts translated, when they're put back as written, then the frame holds them as before, spot's marks among them", () => {
  putTranslations(document.body, [
    { text: TEXTS[0] ?? "", translation: "Slides" },
    { text: TEXTS[1] ?? "", translation: '<a href="#next">Next</a>, <strong>now</strong>.' },
  ]);
  putWritten();
  expect(document.body.innerHTML).toBe(DECK);
});

test("Given the frame's texts that no translation has reached yet, when they're put back as written, then the frame stays as it was, spot's marks among them", () => {
  putWritten();
  expect(document.body.innerHTML).toBe(DECK);
});

test("Given a list item whose words come before a list within it, when the frame's texts are read, then the item's own words are a text beside each item within", () => {
  document.body.innerHTML = "<ul><li>章\n<ul><li>節</li></ul></li></ul>";
  expect(textsIn()).toEqual(["章", "節"]);
});

test("Given links that the file's styles lay out as cards, when the frame's texts are read, then each card is a text of its own", () => {
  document.body.innerHTML =
    '<div><a style="display: block">一枚目</a><a style="display: block">二枚目</a></div>';
  expect(textsIn()).toEqual(["一枚目", "二枚目"]);
});

test("Given a block of figures alone, when the frame's texts are read, then there are none, as it holds no word to translate", () => {
  document.body.innerHTML = "<p>2026 / 12</p>";
  expect(textsIn()).toEqual([]);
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
  expect(textsIn()).toEqual([]);
});

test("Given a translation with no words, when it comes, then the block stays as written", () => {
  putTranslations(document.body, [{ text: TEXTS[0] ?? "", translation: "" }]);
  expect(document.body.innerHTML).toBe(DECK);
});

test("Given a translated block whose words the file's script then drew anew, when the texts are put back as written, then the script's words stay", () => {
  document.body.innerHTML = "<p>一枚目</p>";
  putTranslations(document.body, [{ text: "一枚目", translation: "First" }]);
  document.body.innerHTML = "<p>二枚目</p>";
  putWritten();
  expect(document.body.innerHTML).toBe("<p>二枚目</p>");
});

const show = (written: string, translation: string): void => {
  document.body.innerHTML = `<p>${written}</p>`;
  putTranslations(document.body, [{ text: written, translation }]);
};
const shown = () => document.querySelector("p")?.innerHTML;

test("Given a link in a sentence that the file's script listens to, when the sentence is translated, then a press on the link still reaches the script", () => {
  let pressed = 0;
  document.querySelector("a")?.addEventListener("click", () => {
    pressed += 1;
  });
  putTranslations(document.body, [
    { text: TEXTS[1] ?? "", translation: '<a href="#next">Next</a>, <strong>now</strong>.' },
  ]);
  document.querySelector("a")?.click();
  expect(pressed).toBe(1);
});

test("Given two links in a sentence, when a translation puts them in the other order, then each shows its own words, and its mark goes with it", () => {
  document.body.innerHTML =
    '<p><a href="#a" data-spot-at="1:4">甲</a>の後に<a href="#b" data-spot-at="2:1">乙</a></p>';
  putTranslations(document.body, [
    {
      text: '<a href="#a">甲</a>の後に<a href="#b">乙</a>',
      translation: '<a href="#b">B</a> after <a href="#a">A</a>',
    },
  ]);
  expect(shown()).toBe(
    '<a href="#b" data-spot-at="2:1">B</a> after <a href="#a" data-spot-at="1:4">A</a>',
  );
});

test("Given two figures in elements alike, when a translation puts them in the other order, then each element keeps its own figure, as the file's script may count it up", () => {
  document.body.innerHTML = "<p><b>5</b>件のうち<b>3</b>件</p>";
  const [all, done] = document.querySelectorAll("b");
  putTranslations(document.body, [
    { text: "<b>5</b>件のうち<b>3</b>件", translation: "<b>3</b> of <b>5</b>" },
  ]);
  expect([shown(), all?.textContent, done?.textContent]).toEqual([
    "<b>3</b> of <b>5</b>",
    "5",
    "3",
  ]);
});

test("Given a link with a title, when a translation translates the title too, then the link shows its translated words", () => {
  show('<a title="次の章">次へ</a>進む', '<a title="Next chapter">Next</a> to go on');
  expect(shown()).toBe('<a title="次の章">Next</a> to go on');
});

test.each([
  { how: "leaves out its link", translation: "Go on" },
  { how: "names bold words that it doesn't hold", translation: "<a>Next</a> to <b>go on</b>" },
  { how: "puts bold words in its link", translation: "<a><b>Next</b></a> to go on" },
  { how: "gives Markdown's code in its link's place", translation: "`Next` to go on" },
])(
  "Given a sentence with a link, when a translation of it $how, then the sentence stays as written",
  ({ translation }) => {
    show("<a>次へ</a>進む", translation);
    expect(shown()).toBe("<a>次へ</a>進む");
  },
);

test.each([
  {
    element: "code",
    written: "<code>uname</code>で分かる",
    translation: "`uname` shows it",
    then: "<code>uname</code> shows it",
  },
  {
    element: "code that holds angle brackets",
    written: "<code>add &lt;folder&gt;</code>を使う",
    translation: "Use `add <folder>`",
    then: "Use <code>add &lt;folder&gt;</code>",
  },
  {
    element: "bold words",
    written: "行を<strong>指す</strong>",
    translation: "**Point** at the lines",
    then: "<strong>Point</strong> at the lines",
  },
  {
    element: "a link that holds code",
    written: '任意で<a href="https://cli.github.com/"><code>gh</code></a>',
    translation: "Optionally, [`gh`](https://cli.github.com/)",
    then: 'Optionally, <a href="https://cli.github.com/"><code>gh</code></a>',
  },
])(
  "Given a sentence with $element, when its translation gives Markdown's marks in place of the tags, then the sentence shows it in the file's own elements",
  ({ written, translation, then }) => {
    show(written, translation);
    expect(shown()).toBe(then);
  },
);

test("Given two headings, when the translation of each comes in the tag of the first one's level, then the first shows its translation in the file's own elements, and the second stays as written", () => {
  document.body.innerHTML = '<h1 data-spot-at="1:1">章の<b>題</b></h1><h2>節の題</h2>';
  putTranslations(document.body, [
    { text: "章の<b>題</b>", translation: "<h1><b>Title</b> of the chapter</h1>" },
    { text: "節の題", translation: "<h1>Title of the section</h1>" },
  ]);
  expect(document.body.innerHTML).toBe(
    '<h1 data-spot-at="1:1"><b>Title</b> of the chapter</h1><h2>節の題</h2>',
  );
});

test("Given a sentence that holds backticks of its own beside bold words, when its translation keeps both, then the backticks show as they are", () => {
  show("<b>今</b>`x`を押す", "Press `x` <b>now</b>");
  expect(shown()).toBe("Press `x` <b>now</b>");
});

test("Given a translation with its words in another order and more pieces, when the texts are put back as written, then the sentence is as before, with no more pieces than it had", () => {
  show("<a>次へ</a><b>今</b>進む", "Go <b>now</b> to the <a>next</a> one");
  const translated = shown();
  putWritten();
  expect([translated, shown(), document.querySelector("p")?.childNodes.length]).toEqual([
    "Go <b>now</b> to the <a>next</a> one",
    "<a>次へ</a><b>今</b>進む",
    3,
  ]);
});

test("Given a figure in a translated sentence, when the file's script counts it up, then the sentence shows the new figure, none of it goes to be translated, and it stays once the texts are put back as written", () => {
  show("<b>0</b>回押した", "Pressed <b>0</b> times");
  document.querySelector("b")?.replaceChildren("2");
  const counted = [shown(), textsIn()];
  putWritten();
  expect([counted, shown()]).toEqual([["Pressed <b>2</b> times", []], "<b>2</b>回押した"]);
});

test("Given bold words in a translated sentence, when the file's script puts other words there, then those alone go to be translated, and their translation shows in the sentence", () => {
  show("状態は<b>待機中</b>", "Status: <b>waiting</b>");
  document.querySelector("b")?.replaceChildren("完了");
  const texts = textsIn();
  putTranslations(document.body, [{ text: "完了", translation: "done" }]);
  const translated = shown();
  putWritten();
  expect([texts, translated, shown()]).toEqual([
    ["完了"],
    "Status: <b>done</b>",
    "状態は<b>完了</b>",
  ]);
});

test("Given a translated sentence of texts that the file's script holds, when the script writes in one of them, then the sentence shows as written with the new words, and goes whole to be translated", () => {
  const count = new Text("3");
  document.body.innerHTML = "<p>残り</p>";
  document.querySelector("p")?.append(count, "件");
  putTranslations(document.body, [{ text: "残り3件", translation: "3 left" }]);
  const translated = shown();
  count.data = "4";
  putTranslations(document.body, []);
  expect([translated, shown(), textsIn()]).toEqual(["3 left", "残り4件", ["残り4件"]]);
});

test("Given a translated sentence whose link the file's script then took out, when the texts are put back as written, then the link stays out", () => {
  show("<a>次へ</a>進む", "<a>Next</a> to go on");
  document.querySelector("a")?.remove();
  putWritten();
  expect(shown()).toBe("進む");
});

test("Given a sentence with a comment in its source, when its translation repeats the comment, then the sentence shows its translated words with the file's own comment alone", () => {
  show("次へ<!--仮-->進む", "Next<!--仮--> to go on");
  expect(shown()).toBe("Next to go on<!--仮-->");
});

test("Given a figure in a translated sentence, when the file's script writes in the figure's own text, then the sentence shows the new figure, still translated", () => {
  show("<b>0</b>回押した", "Pressed <b>0</b> times");
  v.parse(v.instance(Text), document.querySelector("b")?.firstChild).data = "2";
  putTranslations(document.body, []);
  expect(shown()).toBe("Pressed <b>2</b> times");
});

test("Given a translated text that the file's script wrote other words in, of the same translation, when the texts are put back as written, then the script's words show", () => {
  show("待機中", "Waiting");
  v.parse(v.instance(Text), document.querySelector("p")?.firstChild).data = "待っています";
  putTranslations(document.body, [{ text: "待っています", translation: "Waiting" }]);
  putWritten();
  expect(shown()).toBe("待っています");
});
