// frameText.ts runs in the frame of an HTML file, so its cases run it in happy-dom's window, on a
// body as spot's server marks it, each start tag with its line and column.
// TODO(rn@ccpm): task 006 builds frameText.ts, and removes each test.failing here.
import { beforeEach, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import {
  blockTextsIn,
  putTranslations,
  putWritten,
} from "../../../../../plugins/spot/server/frameText";

GlobalRegistrator.register({ url: "http://127.0.0.1:7612/html/key/deck.html" });

const DECK =
  '<section data-spot-at="1:1"><h1 data-spot-at="2:3">資料です</h1>' +
  '<p data-spot-at="3:3"><a href="#next" data-spot-at="3:6">次へ</a><strong>今すぐ</strong>進みます。</p></section>';

const TEXTS = ["資料です", '<a href="#next">次へ</a><strong>今すぐ</strong>進みます。'];

beforeEach(() => {
  document.body.innerHTML = DECK;
});

test.failing(
  "Given blocks of words, one holding a link and bold words, within a section, when the frame's texts are read, then each block's words are one text, its inline elements kept and spot's marks left out, in the document's order, and the section that holds them gives none",
  () => {
    expect(blockTextsIn(document.body)).toEqual(TEXTS);
  },
);

test.failing(
  "Given a list, when the frame's texts are read, then each item is a text of its own",
  () => {
    document.body.innerHTML = "<ul><li>一つ目</li><li>二つ目</li></ul>";
    expect(blockTextsIn(document.body)).toEqual(["一つ目", "二つ目"]);
  },
);

test.failing(
  "Given a block of spaces alone, a script, and a style, when the frame's texts are read, then there are none, as none of them is words that a reader reads",
  () => {
    document.body.innerHTML =
      '<p>  </p><script>const label = "文字";</script><style>p { color: red }</style>';
    expect(blockTextsIn(document.body)).toEqual([]);
  },
);

test.failing("Given a frame with no element, when its texts are read, then there are none", () => {
  document.body.innerHTML = "";
  expect(blockTextsIn(document.body)).toEqual([]);
});

test.failing(
  "Given the frame's texts, when a translation of one of them comes, then that block shows it, keeping its own mark, and the block that no translation names stays as written",
  () => {
    putTranslations(document.body, [
      { text: TEXTS[1] ?? "", translation: '<a href="#next">Next</a>, <strong>now</strong>.' },
    ]);
    expect(document.body.innerHTML).toBe(
      '<section data-spot-at="1:1"><h1 data-spot-at="2:3">資料です</h1>' +
        '<p data-spot-at="3:3"><a href="#next">Next</a>, <strong>now</strong>.</p></section>',
    );
  },
);

test.failing(
  "Given the frame's texts translated, when they're put back as written, then the frame holds them as before, spot's marks among them",
  () => {
    putTranslations(document.body, [
      { text: TEXTS[0] ?? "", translation: "Slides" },
      { text: TEXTS[1] ?? "", translation: '<a href="#next">Next</a>, <strong>now</strong>.' },
    ]);
    putWritten(document.body);
    expect(document.body.innerHTML).toBe(DECK);
  },
);

test.failing(
  "Given the frame's texts that no translation has reached yet, when they're put back as written, then the frame stays as it was, spot's marks among them",
  () => {
    putWritten(document.body);
    expect(document.body.innerHTML).toBe(DECK);
  },
);
