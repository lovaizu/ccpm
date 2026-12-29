import { keptView, markChanged, open, restoreView, setAll, setLanguage } from "../../rig";
import { answerRead, asked, notices, reply } from "../../browser";
import type { View } from "../../../../../../../plugins/spot/contract/view";
import { beforeEach, expect, test } from "bun:test";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { newFolder } from "../../../folders";
import { addressesAsked, FOLDER, frameIn, framesInBrowser } from "../../framed";
import { after, answerEach, choose, mountRoute } from "../../mount";
import { answerPassage, answerPieces, passagesAsked, replyToTranslation } from "../../translating";

const PATH = "docs/deck.html";

const OLD = ["<section>", "  <h1>Deck</h1>", "</section>"];
const NEW = ["<section>", "  <h1>Deck</h1>", "  <p>A new slide</p>", "</section>"];

const SEEN = NEW.map((line, index) => `${index + 1}\t${line}`).join("\n");

const text = (lines: string[], end = "\n") => lines.map((line) => `${line}${end}`).join("");

const HEADER = `diff --git a/${PATH} b/${PATH}\n--- a/${PATH}\n+++ b/${PATH}\n`;

const CHANGED = {
  diff: `${HEADER}@@ -1,3 +1,4 @@\n <section>\n   <h1>Deck</h1>\n+  <p>A new slide</p>\n </section>\n`,
  sides: { old: text(OLD), new: text(NEW) },
};

const ADDED = {
  diff: `diff --git a/${PATH} b/${PATH}\nnew file mode 100644\n--- /dev/null\n+++ b/${PATH}\n@@ -0,0 +1,4 @@\n${NEW.map((line) => `+${line}\n`).join("")}`,
  sides: null,
};

const REMOVED = {
  diff: `diff --git a/${PATH} b/${PATH}\ndeleted file mode 100644\n--- a/${PATH}\n+++ /dev/null\n@@ -1,3 +0,0 @@\n${OLD.map((line) => `-${line}\n`).join("")}`,
  sides: null,
};

let top: string;
beforeEach(() => {
  top = newFolder();
  mkdirSync(join(top, "docs"));
});
framesInBrowser(() => top);

let page: HTMLElement | undefined;
let shown: ReturnType<typeof frameIn>;

async function showDiff(
  diff: unknown = CHANGED,
  file: string = text(NEW),
  kept: View = { seen: [] },
): Promise<void> {
  writeFileSync(join(top, PATH), file);
  setLanguage("en");
  open();
  restoreView(kept);
  reply("GET /api/html, a deck");
  page = (await mountRoute(`/?path=${encodeURIComponent(PATH)}&mode=pr`)).shown;
  shown = frameIn(page);
  await answerEach([{ base: "abc123", paths: [PATH] }, diff]);
  if (shown.frame() !== null) shown.postsAsTheFrame();
}

const form = () => page?.querySelector("textarea")?.getAttribute("aria-label") ?? null;

const diffRows = () =>
  [
    ...(page
      ?.querySelector("diffs-container")
      ?.shadowRoot?.querySelectorAll("[data-content] > [data-line]") ?? []),
  ].map((each) => each.textContent);

const view = () => page?.querySelector('[role="radio"][aria-checked="true"]')?.textContent;

const told = async (since: number) => (await notices()).slice(since);

test("Given a changed HTML file in the pull request, when the page shows its diff, then a frame shows the file as it looks, below a header with Translate, Point off, and the view on Rendered", async () => {
  await showDiff();
  expect({
    address: new URL(shown.frame()?.src ?? "").pathname,
    shown: shown.frameDocument().querySelector("p")?.textContent,
    translate: shown.translate()?.textContent,
    pointing: shown.point()?.getAttribute("aria-pressed"),
    view: view(),
    lines: diffRows(),
    asked: addressesAsked(),
  }).toEqual({
    address: `${FOLDER}${PATH}`,
    shown: "A new slide",
    translate: "Translate",
    pointing: "false",
    view: "Rendered",
    lines: [],
    asked: [`/api/diff?base=abc123&path=docs%2Fdeck.html`, "/api/html?path=docs%2Fdeck.html"],
  });
});

test("Given an HTML file the pull request adds, when the page shows its diff, then the frame shows it", async () => {
  await showDiff(ADDED);
  expect(shown.frameDocument().querySelector("p")?.textContent).toBe("A new slide");
});

test("Given an HTML file the pull request removes, when the page shows its diff, then the source's diff shows, with no Point, and the view switch stays", async () => {
  await showDiff(REMOVED);
  expect([shown.frame(), shown.point(), diffRows(), view()]).toEqual([null, null, OLD, "Rendered"]);
});

test("Given a changed HTML file too large for the server to give its two sides, when the page shows its diff, then the source's diff shows, with no Point", async () => {
  await showDiff({ ...CHANGED, sides: null });
  expect([shown.frame(), shown.point(), diffRows()]).toEqual([null, null, NEW]);
});

test("Given a changed HTML file's diff shown, when the user switches to Source, then the source's diff shows in place of the frame, with no Point", async () => {
  await showDiff();
  await after(() => choose(page, "Source"));
  expect([shown.frame(), shown.point(), diffRows()]).toEqual([null, null, NEW]);
});

test("Given a changed HTML file's diff in Source, when the user switches back to Rendered, then the frame shows the file again", async () => {
  await showDiff();
  await after(() => choose(page, "Source"));
  reply("GET /api/html, a deck");
  await after(() => choose(page, "Rendered"));
  expect([shown.frameDocument().querySelector("p")?.textContent, diffRows()]).toEqual([
    "A new slide",
    [],
  ]);
});

test("Given Point on in the diff's frame, when a part is clicked, then the comment form opens on the new side's lines of its element, and Point turns off", async () => {
  await showDiff();
  await after(() => shown.point()?.click());
  await after(() => shown.clickInFrame("p"));
  expect([keptView().open, form(), shown.isPointing()]).toEqual([
    { kind: "form", range: { start: 3, end: 3, side: "new", seen: SEEN } },
    "Comment on line 3 of the new side",
    false,
  ]);
});

test("Given a new side whose lines end in CRLF, when a part is picked, then the form opens on the lines of its element", async () => {
  const file = text(NEW, "\r\n");
  await showDiff({ ...CHANGED, sides: { old: text(OLD, "\r\n"), new: file } }, file);
  await after(() => shown.point()?.click());
  await after(() => shown.clickInFrame("p"));
  expect(form()).toBe("Comment on line 3 of the new side");
});

test("Given text selected in the diff's frame across two elements, when the frame tells of it, then the form opens on the new side's lines of both, with the text", async () => {
  await showDiff();
  await after(() =>
    shown.fromFrame({
      spot: "selected",
      text: "Deck A new",
      x: 1,
      y: 2,
      shown: text(NEW),
      first: ["2:3"],
      last: ["3:3"],
    }),
  );
  expect(keptView().open).toEqual({
    kind: "form",
    range: { start: 2, end: 3, side: "new", text: "Deck A new", seen: SEEN },
  });
});

test("Given the frame showing a newer file than the diff was read from, when a part is picked, then no form opens, and the page says the file changed", async () => {
  await showDiff(CHANGED, text(["<h2>Agenda</h2>", ...NEW]));
  const before = (await notices()).length;
  await after(() => shown.point()?.click());
  await after(() => shown.clickInFrame("p"));
  expect([keptView().open, (await told(before)).map(({ title }) => String(title))]).toEqual([
    undefined,
    [expect.stringContaining("this file changed after the page showed it")],
  ]);
});

test("Given a changed HTML file's diff shown, when the server tells a change to the file, then the frame shows the new version", async () => {
  await showDiff();
  const next = ["<section>", "  <h1>Fixed</h1>", "</section>"];
  writeFileSync(join(top, PATH), text(next));
  await after(() => markChanged(PATH));
  answerRead({ base: "abc123", paths: [PATH] }, "/api/pull-request");
  answerRead(
    {
      diff: `${HEADER}@@ -2 +2 @@\n-  <h1>Deck</h1>\n+  <h1>Fixed</h1>\n`,
      sides: { old: text(OLD), new: text(next) },
    },
    "/api/diff",
  );
  await after(() => {});
  expect(shown.frameDocument().querySelector("h1")?.textContent).toBe("Fixed");
});

const JAPANESE = ["<section>", "  <h1>資料です diff</h1>", "</section>"];

const japanese = {
  diff: `${HEADER}@@ -1,3 +1,3 @@\n <section>\n-  <h1>古い資料です</h1>\n+  <h1>資料です diff</h1>\n </section>\n`,
  sides: {
    old: text(["<section>", "  <h1>古い資料です</h1>", "</section>"]),
    new: text(JAPANESE),
  },
};

test.todo(
  "TODO(rn@ccpm): Given a changed HTML file's diff, when the frame shows the file, then what the pull request changed is marked over it, and the header tells of each change that the frame can't show",
);

test("Given the diff of a Japanese HTML file shown, when the user turns translation on, then the frame's texts alone go to be translated, and the translation shows in place", async () => {
  await showDiff(japanese, text(JAPANESE));
  replyToTranslation(1);
  asked.length = 0;
  await after(() => shown.translate()?.click());
  const passages = passagesAsked().length;
  await answerPassage(-1, [{ id: 0, text: "Slides" }]);
  expect([passages, shown.frameDocument().querySelector("h1")?.textContent]).toEqual([1, "Slides"]);
});

test("Given the diff of a Japanese HTML file in Source, when the user turns translation on, then each side's source goes to be translated, and each line of the diff shows from its side's translation", async () => {
  await showDiff(japanese, text(JAPANESE), { seen: [], rendered: false });
  replyToTranslation(2);
  await after(() => shown.translate()?.click());
  await answerPieces(0, [2, "資料です diff", "Slides"]);
  await answerPieces(1, [2, "古い資料です", "Old slides"]);
  expect(diffRows()).toEqual([
    "<section>",
    "  <h1>Old slides</h1>",
    "  <h1>Slides</h1>",
    "</section>",
  ]);
});

test("Given a thread on the new side of an HTML file's diff, when it's opened over the frame, then the file's header is marked for it, as the page can't see its line in the frame", async () => {
  setAll([
    {
      id: "t1",
      path: PATH,
      diff: true,
      lines: { start: 3, end: 3, side: "new" },
      exchanges: [{ id: "e1", comment: "Say more here.", state: "done" }],
    },
  ]);
  await showDiff(CHANGED, text(NEW), {
    seen: [],
    picked: PATH,
    open: { kind: "thread", id: "t1" },
  });
  expect(page?.querySelector('[data-line="0"]')?.classList.contains("bg-mark")).toBe(true);
});
