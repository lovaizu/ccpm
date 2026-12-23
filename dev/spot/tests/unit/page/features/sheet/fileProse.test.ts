import "../../browser";
import { expect, test } from "bun:test";
import { htmlProse, markdownProse, sourceProse } from "../../../../../src/features/sheet/fileProse";

// TODO(rn@ccpm): 003 builds the first, 004 the second, and 005 the third, each taking `failing` off.
test.failing(
  "Given the prose of a Markdown file, when its blocks are taken, then each is numbered from 0 down the page, a heading with its level, and the words tell its language",
  () => {
    const prose = [
      { text: "Notes", words: "Notes", lineFrom1: 1, headingLevel: 1 },
      { text: "It keeps **each** note.", words: "It keeps each note.", lineFrom1: 3 },
    ];
    expect(markdownProse("README.md", prose)).toEqual({
      path: "README.md",
      form: "markdown",
      blocks: [
        { id: 0, text: "Notes", headingLevel: 1 },
        { id: 1, text: "It keeps **each** note." },
      ],
      words: ["Notes", "It keeps each note."],
    });
  },
);

test.failing(
  "Given the texts of an HTML file, when its blocks are taken, then each goes as the HTML it is, and the words are without its tags",
  () => {
    expect(htmlProse("deck.html", ["Notes", "It keeps <b>each</b> note."])).toEqual({
      path: "deck.html",
      form: "markdown",
      blocks: [
        { id: 0, text: "Notes" },
        { id: 1, text: "It keeps <b>each</b> note." },
      ],
      words: ["Notes", "It keeps each note."],
    });
  },
);

test.failing(
  "Given the lines of a code file, when its blocks are taken, then each run that holds a letter goes by its first line's number, with no words, as its code would count as English",
  () => {
    expect(sourceProse("src/a.ts", ["// メモ", "run();", "", "});", "", "stop();"])).toEqual({
      path: "src/a.ts",
      form: "source",
      blocks: [
        { id: 1, text: "// メモ\nrun();" },
        { id: 6, text: "stop();" },
      ],
    });
  },
);
