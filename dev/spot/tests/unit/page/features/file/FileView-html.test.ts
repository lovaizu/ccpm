// The frame loads the file from spot's own server/html.ts, with the picker that it puts in, so
// that the pick that the page hears is the one the browser would carry from the frame.
import {
  asked,
  bodiesAsked,
  browserSettings,
  commandIdAt,
  fetchSettings,
  notices,
  reply,
  TOKEN,
} from "../../browser";
import { beforeEach, expect, test } from "bun:test";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createComponent } from "@solidjs/web";
import * as v from "valibot";
import { htmlFileOf } from "../../../../../../../plugins/spot/server/html";
import FileView from "../../../../../src/features/file/FileView";
import { setLanguage } from "../../../../../src/i18n/language";
import { open, settle as settleResult } from "../../../../../src/state/commands";
import { markChanged } from "../../../../../src/state/files";
import { restorePreferences } from "../../../../../src/state/preferences";
import { keptView } from "../../../../../src/state/view";
import { displayAsInBrowser } from "../../../displays";
import { newFolder } from "../../../folders";
import { after, choose as chooseIn, mount, toggleNamed } from "../../mount";
import { answerPassage, partComes, passagesAsked, replyToTranslation } from "../../translating";

const FOLDER = "/html/zyf-nyuFHdv3X25H_IVRB0/";

const DECK = [
  "<section>",
  "  <h1>Deck</h1>",
  "</section>",
  "<script>document.body.append(Object.assign(document.createElement('div'), { id: 'drawn' }))</script>",
];

const SEEN = DECK.map((line, index) => `${index + 1}\t${line}`).join("\n");

displayAsInBrowser();

let top: string;
beforeEach(() => {
  top = newFolder();
  mkdirSync(join(top, "docs"));
  writeFileSync(join(top, "docs", "deck.html"), `${DECK.join("\n")}\n`);
});

// happy-dom loads a frame and runs its scripts only once told to. The frame's address goes to
// spot's server/html.ts, as the browser asks spot's server for it. The warning of happy-dom's
// insecure environment is for code from outside, and the frame runs only the deck above and spot's
// picker.
Object.assign(browserSettings, {
  enableIframePageLoading: true,
  enableJavaScriptEvaluation: true,
  suppressInsecureJavaScriptEnvironmentWarning: true,
});
Object.assign(fetchSettings, {
  interceptor: {
    async beforeAsyncRequest({ request }: { request: Request }) {
      const answer = htmlFileOf(new URL(request.url).pathname, top, TOKEN);
      return new Response(await answer.text(), {
        status: answer.status,
        headers: Object.fromEntries(answer.headers),
      });
    },
  },
});

let page: HTMLElement | undefined;

const frame = () => page?.querySelector("iframe") ?? null;
function frameDocument(): Document {
  const shown = frame()?.contentDocument;
  if (shown === null || shown === undefined) throw new Error("the page shows no frame's document");
  return shown;
}

const point = () => toggleNamed(page, "Point");
const translate = () => toggleNamed(page, "Translate");
const isPointing = () => point()?.getAttribute("aria-pressed") === "true";
const form = () => page?.querySelector("textarea")?.getAttribute("aria-label") ?? null;

function replyAddress(): void {
  reply("GET /api/html, a deck");
}

async function showDeck(lines: string[] = DECK): Promise<void> {
  open();
  replyAddress();
  reply("POST /api/commands, tree");
  page = await mount(() =>
    createComponent(FileView, { path: "docs/deck.html", onClose: () => {} }),
  );
  settleResult(commandIdAt(-1), { lines });
  await after(() => {});
  postsAsTheFrame();
}

// happy-dom gives a message that the picker posts to the page the page's own window as its source,
// where the HTML standard gives the frame's
// (https://html.spec.whatwg.org/multipage/web-messaging.html#posting-messages), so the page's window
// posts as the frame does.
function postsAsTheFrame(): void {
  const parent = v.parse(v.instance(Window), frame()?.contentWindow?.parent);
  parent.postMessage = (data: unknown) => {
    setTimeout(() =>
      parent.dispatchEvent(new MessageEvent("message", { data, source: frame()?.contentWindow })),
    );
  };
}

function fromFrame(data: unknown): void {
  frame()?.contentWindow?.parent.postMessage(data, "*");
}

// The server tells of `path`, a file beside the deck, so that the frame shows the deck again only
// where it watches that file.
async function changeBeside(text: string, path: string): Promise<void> {
  writeFileSync(join(top, "docs", "deck.html"), text);
  await after(() => markChanged(path));
  await after(() => {});
}

// The new frame's texts may go to be translated before the case answers for the file's lines.
function fileCommandFromEnd(): number {
  const bodies = bodiesAsked();
  return bodies.findLastIndex((body) => v.is(FileCommand, body)) - bodies.length;
}

const FileCommand = v.object({ command: v.literal("file") });

async function changeDeck(text: string): Promise<void> {
  writeFileSync(join(top, "docs", "deck.html"), text);
  reply("POST /api/commands, tree");
  await after(() => markChanged("docs/deck.html"));
  settleResult(commandIdAt(fileCommandFromEnd()), { lines: text.split("\n").slice(0, -1) });
  await after(() => {});
}

const shownTitle = () => frameDocument().querySelector("h1")?.textContent;

function choose(name: "Source" | "Rendered"): void {
  chooseIn(page, name);
}

function clickInFrame(selector: string): void {
  frameDocument().querySelector<HTMLElement>(selector)?.click();
}

test("Given an HTML file picked, when the page shows it, then a frame at the address the server gave shows the file as it looks, below a header with Point off and the view on Rendered", async () => {
  await showDeck();
  expect({
    address: new URL(frame()?.src ?? "").pathname,
    title: frame()?.title,
    shown: frameDocument().querySelector("h1")?.textContent,
    drawn: frameDocument().querySelector("#drawn") !== null,
    point: point()?.textContent,
    pointing: isPointing(),
    view: page?.querySelector('[role="radio"][aria-checked="true"]')?.textContent,
    asked: asked.map((each) => each.path),
  }).toEqual({
    address: `${FOLDER}docs/deck.html`,
    title: "docs/deck.html",
    shown: "Deck",
    drawn: true,
    point: "Point",
    pointing: false,
    view: "Rendered",
    asked: ["/api/html?path=docs%2Fdeck.html", "/api/commands"],
  });
});

test("Given an HTML file shown, when the user switches it to Source, then its lines show in place of the frame, with no Point, and the switch is kept", async () => {
  await showDeck();
  await after(() => choose("Source"));
  expect({
    frame: frame() !== null,
    point: point() !== null,
    lines: page?.textContent?.includes("<h1>Deck</h1>"),
    rendered: keptView().rendered,
  }).toEqual({ frame: false, point: false, lines: true, rendered: false });
});

test("Given an HTML file switched to Source, when the user switches it back to Rendered, then the frame shows it again at the address the server gives", async () => {
  await showDeck();
  await after(() => choose("Source"));
  replyAddress();
  await after(() => choose("Rendered"));
  expect([frameDocument().querySelector("h1")?.textContent, keptView().rendered]).toEqual([
    "Deck",
    true,
  ]);
});

test("Given Point on, when a part of the HTML file is clicked, then the comment form opens on the lines of its element and Point turns off", async () => {
  await showDeck();
  await after(() => point()?.click());
  const pointed = isPointing();
  await after(() => clickInFrame("h1"));
  expect({
    pointed,
    open: keptView().open,
    form: form(),
    pointing: isPointing(),
  }).toEqual({
    pointed: true,
    open: { kind: "form", range: { start: 2, end: 2, seen: SEEN } },
    form: "Comment on line 2",
    pointing: false,
  });
});

test("Given a part picked, when another part is clicked, then the form stays on the lines of the first, as the pick turned Point off in the frame too", async () => {
  await showDeck();
  await after(() => point()?.click());
  await after(() => clickInFrame("h1"));
  await after(() => clickInFrame("section"));
  expect(keptView().open).toEqual({ kind: "form", range: { start: 2, end: 2, seen: SEEN } });
});

test("Given Point on, when Esc is pressed in the frame, then Point turns off and no form opens", async () => {
  await showDeck();
  await after(() => point()?.click());
  await after(() => frameDocument().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
  expect([isPointing(), keptView().open]).toEqual([false, undefined]);
});

test("Given Point on, when Esc is pressed on the page, then Point turns off, and a part clicked then opens no form", async () => {
  await showDeck();
  await after(() => point()?.click());
  await after(() => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
  const pointing = isPointing();
  await after(() => clickInFrame("h1"));
  expect([pointing, keptView().open]).toEqual([false, undefined]);
});

test("Given Point on, when the user switches to Source and back to Rendered, then Point is off, and a part clicked opens no form", async () => {
  await showDeck();
  await after(() => point()?.click());
  await after(() => choose("Source"));
  replyAddress();
  await after(() => choose("Rendered"));
  const pointing = isPointing();
  await after(() => clickInFrame("h1"));
  expect([pointing, keptView().open]).toEqual([false, undefined]);
});

test("Given the file changed after the frame showed it, when a part is picked, then no form opens, and the page says the file changed and how to pick again", async () => {
  await showDeck(["<section>", "  <h2>Agenda</h2>", ...DECK.slice(1)]);
  const before = (await notices()).length;
  await after(() => point()?.click());
  await after(() => clickInFrame("h1"));
  expect({
    open: keptView().open,
    told: (await notices()).slice(before),
    pointing: isPointing(),
  }).toEqual({
    open: undefined,
    told: [
      {
        type: "info",
        title:
          "spot: this file changed after the page showed it, so the part you picked may be on other lines now. Pick again once the page shows the file as it is now.",
      },
    ],
    pointing: false,
  });
});

test("Given a part that the file's own script drew, which no element of its source holds, when it's picked, then no form opens, and the page says why", async () => {
  await showDeck();
  const before = (await notices()).length;
  await after(() => point()?.click());
  await after(() => clickInFrame("#drawn"));
  expect({ open: keptView().open, told: (await notices()).slice(before) }).toEqual({
    open: undefined,
    told: [
      {
        type: "info",
        title:
          "spot: the part you picked lies in no element that the file's source writes, so it has no lines to comment on. Pick a part inside one, or press + for the whole file.",
      },
    ],
  });
});

test("Given Point on, when a message in the picker's form comes from another window than the frame, then no form opens and Point stays on", async () => {
  await showDeck();
  await after(() => point()?.click());
  await after(() =>
    window.dispatchEvent(
      new MessageEvent("message", {
        data: { spot: "picked", marks: ["2:3"], shown: `${DECK.join("\n")}\n` },
        source: window,
      }),
    ),
  );
  expect([keptView().open, isPointing()]).toEqual([undefined, true]);
});

test("Given an HTML file shown, scrolled and on a slide that the address's # holds, when the server tells a change to it, then the frame shows the new version at once, on that slide and scrolled where the user had it", async () => {
  await showDeck();
  frameDocument().documentElement.scrollTop = 300;
  frame()?.contentWindow?.location.assign(`${frame()?.src}#/2`);
  await changeDeck("<section>\n  <h1>Fixed</h1>\n</section>\n");
  expect({
    shown: shownTitle(),
    slide: frame()?.contentWindow?.location.hash,
    top: frameDocument().documentElement.scrollTop,
  }).toEqual({ shown: "Fixed", slide: "#/2", top: 300 });
});

test("Given the frame shown again after a change, when the server tells another change to the file, then the frame shows that version too", async () => {
  await showDeck();
  await changeDeck("<h1>Second</h1>\n");
  await changeDeck("<h1>Third</h1>\n");
  expect(shownTitle()).toBe("Third");
});

test("Given Point on, when the file changes, then the new version shows with Point still on, and a part clicked opens the form on its lines", async () => {
  await showDeck();
  await after(() => point()?.click());
  await changeDeck("<section>\n\n  <h1>Fixed</h1>\n</section>\n");
  postsAsTheFrame();
  await after(() => clickInFrame("h1"));
  expect([shownTitle(), keptView().open]).toEqual([
    "Fixed",
    {
      kind: "form",
      range: { start: 3, end: 3, seen: "1\t<section>\n2\t\n3\t  <h1>Fixed</h1>\n4\t</section>" },
    },
  ]);
});

test("Given the frame loaded a stylesheet beside the deck, when the server tells a change to the stylesheet, then the frame shows the deck again", async () => {
  await showDeck();
  await after(() => fromFrame({ spot: "used", addresses: [`${FOLDER}docs/deck.css`] }));
  await changeBeside("<h1>Restyled</h1>\n", "docs/deck.css");
  expect(shownTitle()).toBe("Restyled");
});

test("Given a file that the frame never loaded, when the server tells a change to it, then the frame keeps the deck as it showed it", async () => {
  await showDeck();
  await changeBeside("<h1>Unseen</h1>\n", "docs/notes.css");
  expect(shownTitle()).toBe("Deck");
});

test("Given the frame told of a file at the address of another folder, when the server tells a change to that file's path, then the frame keeps the deck as it showed it", async () => {
  await showDeck();
  await after(() => fromFrame({ spot: "used", addresses: ["/html/other/docs/deck.css"] }));
  await changeBeside("<h1>Unseen</h1>\n", "docs/deck.css");
  expect(shownTitle()).toBe("Deck");
});

test("Given the frame told of an address that isn't URL-encoded beside a stylesheet, when the server tells a change to the stylesheet, then the frame shows the deck again", async () => {
  await showDeck();
  await after(() =>
    fromFrame({ spot: "used", addresses: [`${FOLDER}docs/%E0.css`, `${FOLDER}docs/deck.css`] }),
  );
  await changeBeside("<h1>Restyled</h1>\n", "docs/deck.css");
  expect(shownTitle()).toBe("Restyled");
});

test("Given a change that the page didn't tell the frame of, when the frame tells a place, then the frame keeps the deck as it showed it", async () => {
  await showDeck();
  writeFileSync(join(top, "docs", "deck.html"), "<h1>Unseen</h1>\n");
  await after(() => fromFrame({ spot: "place", hash: "#/9", scrolls: [] }));
  await after(() => {});
  expect([shownTitle(), new URL(frame()?.src ?? "").hash]).toEqual(["Deck", ""]);
});

// Each case's deck holds texts of its own, named by `tag`, as the page asks for a text once.
const deckOf = (tag: string) => [
  "<section>",
  `  <h1>資料です ${tag}</h1>`,
  `  <p><a href="#next">次へ</a>進みます ${tag}</p>`,
  "</section>",
  `<script>document.body.append(Object.assign(document.createElement('p'), { textContent: 'あとから描きました ${tag}' }))</script>`,
];

const blocksOf = (tag: string) => [
  { id: 0, text: `資料です ${tag}`, headingLevel: 1 },
  { id: 1, text: `<a href="#next">次へ</a>進みます ${tag}` },
  { id: 2, text: `あとから描きました ${tag}` },
];

const translationsOf = (tag: string, by = "") => [
  { id: 0, text: `Slides ${tag}${by}` },
  { id: 1, text: `<a href="#next">Next</a> to go on ${tag}${by}` },
  { id: 2, text: `Drawn later ${tag}${by}` },
];

const NAMES = [{ written: "資料", name: "slides" }];

// The link is the file's own, with its mark.
const shownOf = (tag: string, by = "") => [
  `Slides ${tag}${by}`,
  `<a data-spot-at="3:6" href="#next">Next</a> to go on ${tag}${by}`,
  `Drawn later ${tag}${by}`,
];

const frameTexts = () =>
  [...frameDocument().querySelectorAll("h1, p")].map((each) => each.innerHTML);

async function showLines(deck: string[]): Promise<void> {
  writeFileSync(join(top, "docs", "deck.html"), `${deck.join("\n")}\n`);
  await showDeck(deck);
  asked.length = 0;
}

const paramsAsked = () =>
  passagesAsked().map((body) => v.parse(v.object({ params: v.unknown() }), body).params);

async function askForDeck(tag: string): Promise<void> {
  await showLines(deckOf(tag));
  replyToTranslation(1);
  await after(() => translate()?.click());
}

async function translateDeck(tag: string): Promise<void> {
  await askForDeck(tag);
  await answerPassage(-1, translationsOf(tag), NAMES);
}

const EN_BY_SONNET = { language: "en", model: "sonnet", form: "html" };

test("Given an HTML file in Japanese shown rendered, when the user turns translation on, then the texts that the frame draws, its script's among them, go in one passage with the whole file, the heading with its level, and the frame shows each translation in its text's place", async () => {
  await translateDeck("on");
  expect([paramsAsked(), frameTexts()]).toEqual([
    [{ ...EN_BY_SONNET, blocks: blocksOf("on"), whole: blocksOf("on") }],
    shownOf("on"),
  ]);
});

test("Given an HTML file whose translation is on its way, when the model has written one text's, then the frame shows it in its text's place, and the others as written", async () => {
  await askForDeck("midway");
  await partComes(0, ...translationsOf("midway").slice(0, 1));
  const read = frameTexts();
  // So that the file waits into no other case.
  await answerPassage(0, []);
  expect(read).toEqual([
    "Slides midway",
    '<a data-spot-at="3:6" href="#next">次へ</a>進みます midway',
    "あとから描きました midway",
  ]);
});

const isUnderWay = () => page?.querySelector('[data-slot="toggle"] [role="progressbar"]') !== null;

const modelButton = () =>
  page?.querySelector<HTMLElement>('button[aria-label^="Translation\'s model"]');

test("Given an HTML file in Japanese shown rendered, when the user turns translation on, then Translate, with the button of the model beside it, shows that it's under way until the translation comes", async () => {
  await askForDeck("under way");
  const shown = [isUnderWay()];
  await answerPassage(-1, translationsOf("under way"), NAMES);
  shown.push(isUnderWay());
  expect([shown, translate()?.nextElementSibling === modelButton()]).toEqual([[true, false], true]);
});

test("Given an HTML file translated by Sonnet, when the user picks Haiku and then Sonnet again, then the frame shows Haiku's translation once it comes, and then Sonnet's with nothing asked", async () => {
  await translateDeck("model");
  asked.length = 0;
  reply("PUT /api/preferences", "POST /api/commands, tree");
  await after(() => modelButton()?.click());
  const waiting = frameTexts()[0];
  await answerPassage(-1, translationsOf("model", " by Haiku"), NAMES);
  const byHaiku = frameTexts();
  const toHaiku = paramsAsked();
  asked.length = 0;
  reply("PUT /api/preferences");
  await after(() => modelButton()?.click());
  await after(() => {});
  const bySonnet = frameTexts();
  restorePreferences({});
  expect([waiting, toHaiku, byHaiku, bySonnet, paramsAsked()]).toEqual([
    "資料です model",
    [
      {
        ...EN_BY_SONNET,
        model: "haiku",
        blocks: blocksOf("model"),
        names: NAMES,
        whole: blocksOf("model"),
      },
    ],
    shownOf("model", " by Haiku"),
    shownOf("model"),
    [],
  ]);
});

test("Given an HTML file translated, when the user turns translation off, then the frame shows each text as written", async () => {
  await translateDeck("off");
  await after(() => translate()?.click());
  expect(frameTexts()).toEqual([
    "資料です off",
    '<a data-spot-at="3:6" href="#next">次へ</a>進みます off',
    "あとから描きました off",
  ]);
});

test("Given an HTML file translated, when the user picks a translated part with Point, then the comment form opens on the lines of its element, as on the file as written", async () => {
  await translateDeck("pick");
  await after(() => point()?.click());
  await after(() => clickInFrame("h1"));
  expect(form()).toBe("Comment on line 2");
});

test("Given an HTML file translated, when the server tells a change to it, then the new frame shows each text translated, and only a text that changed goes to be translated", async () => {
  await translateDeck("change");
  reply("POST /api/commands, tree");
  asked.length = 0;
  const changed = [
    "<section>",
    "  <h1>資料です change</h1>",
    "  <p>直しました。</p>",
    "</section>",
  ];
  await changeDeck(`${changed.join("\n")}\n`);
  postsAsTheFrame();
  await after(() => {});
  const sent = paramsAsked();
  await answerPassage(-1, [{ id: 1, text: "It's fixed." }], NAMES);
  expect([sent, frameTexts()]).toEqual([
    [
      {
        ...EN_BY_SONNET,
        blocks: [{ id: 1, text: "直しました。" }],
        names: NAMES,
        whole: [...blocksOf("change").slice(0, 1), { id: 1, text: "直しました。" }],
      },
    ],
    ["Slides change", "It's fixed."],
  ]);
});

test("Given an HTML file translated, when its script draws a new text and then an earlier one again, as a deck does with a slide, then the earlier one shows its translation still", async () => {
  await translateDeck("again");
  reply("POST /api/commands, tree");
  await after(() => {
    const slide = frameDocument().createElement("p");
    slide.textContent = "次のスライドです again";
    frameDocument().body.append(slide);
  });
  postsAsTheFrame();
  await after(() => {});
  await answerPassage(-1, [{ id: 3, text: "Next slide again" }], NAMES);
  await after(() => {
    frameDocument().querySelector("h1")?.replaceChildren("資料です again");
  });
  expect(frameTexts()).toEqual([...shownOf("again"), "Next slide again"]);
});

test("Given an HTML file in the page's language already, when the user turns translation on, then nothing goes to be translated", async () => {
  await showLines(["<h1>Deck in English</h1>"]);
  await after(() => translate()?.click());
  expect(asked).toEqual([]);
});

test("Given an HTML file whose few Japanese words lie in tags of many English names, when the user turns translation on, then its text goes to be translated, as a tag's names are no prose", async () => {
  const text = '<a class="button primary large rounded" href="#next">次へ</a>';
  await showLines([`<p>${text}</p>`]);
  replyToTranslation(1);
  await after(() => translate()?.click());
  const sent = paramsAsked();
  await answerPassage(-1, [{ id: 0, text }], NAMES);
  expect(sent).toEqual([{ ...EN_BY_SONNET, blocks: [{ id: 0, text }], whole: [{ id: 0, text }] }]);
});

test("Given translation off, when a script of the file sends a text in the picker's form, then nothing goes to be translated", async () => {
  await showLines(["<h1>資料</h1>"]);
  await after(() => fromFrame({ spot: "texts", texts: [{ text: "送られた文章です" }] }));
  expect(asked).toEqual([]);
});

test("Given an HTML file in Japanese translated into English, when the page turns to Japanese, then the frame shows each text as written", async () => {
  await translateDeck("language");
  await after(() => setLanguage("ja"));
  const shown = frameDocument().querySelector("h1")?.textContent;
  await after(() => setLanguage(undefined));
  expect(shown).toBe("資料です language");
});
