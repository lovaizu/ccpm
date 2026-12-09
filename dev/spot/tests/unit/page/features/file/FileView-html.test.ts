// How the page shows an HTML file and puts a pick on it together. The frame loads the file from
// spot's own server/html.ts, with the picker that it puts in, run by happy-dom, so that the pick
// that the page hears is the one the browser would carry from the frame.
import { asked, idOf, notices, reply, settle, TOKEN } from "../../browser";
import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createComponent, render } from "@solidjs/web";
import { flush } from "solid-js";
import { htmlFileOf } from "../../../../../../../plugins/spot/server/html";
import FileView from "../../../../../src/features/file/FileView";
import { open, settle as settleResult } from "../../../../../src/state/commands";
import { markChanged } from "../../../../../src/state/files";
import { keepView, keptView } from "../../../../../src/state/view";
import { newFolder } from "../../../folders";

// The address of the deck's folder, docs/, that the frame loads it and each file beside it at, by
// the key that the server makes for that folder with the token.
const FOLDER = "/html/zyf-nyuFHdv3X25H_IVRB0/";

// The deck that the frame shows, its h1 starting on line 2 at column 3, and a part that its own
// script draws, which no element of its source holds.
const DECK = [
  "<section>",
  "  <h1>Deck</h1>",
  "</section>",
  "<script>document.body.append(Object.assign(document.createElement('div'), { id: 'drawn' }))</script>",
];

let top: string;
beforeEach(() => {
  top = newFolder();
  mkdirSync(join(top, "docs"));
  writeFileSync(join(top, "docs", "deck.html"), `${DECK.join("\n")}\n`);
});

// happy-dom loads the frame and runs its scripts, the file's own and the picker that the server
// puts in, only once told to. The frame's address goes to spot's server/html.ts, as the browser
// asks spot's server for it. The warning of happy-dom's insecure environment is for code from
// outside, and the frame runs only the deck above and spot's picker.
const settings = (window as any).happyDOM.settings;
settings.enableIframePageLoading = true;
settings.enableJavaScriptEvaluation = true;
settings.suppressInsecureJavaScriptEnvironmentWarning = true;
settings.fetch.interceptor = {
  async beforeAsyncRequest({ request, window: frame }: { request: Request; window: Window }) {
    const answer = htmlFileOf(new URL(request.url).pathname, top, TOKEN);
    return new (frame as any).Response(await answer.text(), {
      status: answer.status,
      headers: Object.fromEntries(answer.headers),
    });
  },
};

// The page that each test mounts, which goes once it ends, with where the user stands as it was.
let page: HTMLElement | undefined;
let dispose: (() => void) | undefined;
afterEach(() => {
  dispose?.();
  page?.remove();
  keepView({ open: undefined, rendered: undefined });
  flush();
});

const frame = () => page?.querySelector("iframe") ?? null;
const frameDocument = () => frame()?.contentWindow?.document as Document;
const point = () => page?.querySelector<HTMLElement>('[data-slot="toggle"]') ?? null;
const isPointing = () => point()?.getAttribute("aria-pressed") === "true";
const form = () => page?.querySelector("textarea")?.getAttribute("aria-label") ?? null;

// Lets the page and the frame settle after `act`.
async function after(act: () => void): Promise<void> {
  act();
  flush();
  await settle();
  flush();
}

// Has the server answer the frame's address as it did for the deck.
function replyAddress(): void {
  reply("GET /api/html, a deck");
}

/**
 * Mounts the page with docs/deck.html picked, its lines `lines` as the server gives them now, and
 * waits until the frame shows the deck. happy-dom gives a message that the picker posts to the
 * page the page's own window as its source, where the HTML standard gives the frame's
 * (https://html.spec.whatwg.org/multipage/web-messaging.html#posting-messages), so the page's
 * window posts as the frame does.
 */
async function showDeck(lines: string[] = DECK): Promise<void> {
  open();
  replyAddress();
  reply("POST /api/commands, tree");
  page = document.createElement("div");
  document.body.append(page);
  const shown = page;
  dispose = render(
    () => createComponent(FileView, { path: "docs/deck.html", onDiff: false, onClose: () => {} }),
    shown,
  );
  flush();
  await settle();
  settleResult(idOf("POST /api/commands, tree"), { lines });
  await after(() => {});
  postsAsTheFrame();
}

// Has the page's window, as the frame reaches it, post each message as the frame's.
function postsAsTheFrame(): void {
  const parent = frame()?.contentWindow?.parent as Window;
  parent.postMessage = (data: unknown) => {
    setTimeout(() =>
      parent.dispatchEvent(new MessageEvent("message", { data, source: frame()?.contentWindow })),
    );
  };
}

// Has the page hear the message `data` from the frame, as the picker in it sends one.
function fromFrame(data: unknown): void {
  frame()?.contentWindow?.parent.postMessage(data, "*");
}

// Writes `text` as docs/deck.html, then has the server tell the page of a change to `path`, a file
// beside the deck, so that the frame shows the deck again only where it watches that file.
async function changeBeside(text: string, path: string): Promise<void> {
  writeFileSync(join(top, "docs", "deck.html"), text);
  await after(() => markChanged(path));
  await after(() => {});
}

// Writes `text` as docs/deck.html, then has the server tell the page of the change, and give the
// deck's lines as the page reads them again.
async function changeDeck(text: string): Promise<void> {
  writeFileSync(join(top, "docs", "deck.html"), text);
  reply("POST /api/commands, tree");
  await after(() => markChanged("docs/deck.html"));
  settleResult(idOf("POST /api/commands, tree"), { lines: text.split("\n").slice(0, -1) });
  await after(() => {});
}

// What the frame's deck says in its h1.
const shownTitle = () => frameDocument().querySelector("h1")?.textContent;

// Chooses the view `name` in the file's header.
function choose(name: "Source" | "Rendered"): void {
  const option = [...(page?.querySelectorAll<HTMLElement>('[role="radio"]') ?? [])].find(
    (each) => each.textContent === name,
  );
  option?.click();
}

// Clicks the part that `selector` finds in the frame.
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
    open: { kind: "form", range: { start: 2, end: 2 } },
    form: "Comment on line 2",
    pointing: false,
  });
});

test("Given a part picked, when another part is clicked, then the form stays on the lines of the first, as the pick turned Point off in the frame too", async () => {
  await showDeck();
  await after(() => point()?.click());
  await after(() => clickInFrame("h1"));
  await after(() => clickInFrame("section"));
  expect(keptView().open).toEqual({ kind: "form", range: { start: 2, end: 2 } });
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
    { kind: "form", range: { start: 3, end: 3 } },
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
