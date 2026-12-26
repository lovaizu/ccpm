// What App holds and hands down, against the stream of a server that kept the work.
import {
  answerRead,
  asked,
  readyIn,
  reply,
  replyHeldBefore,
  replyThenStop,
  settleOnFakeClock,
} from "./browser";
import { afterEach, expect, jest, mock, test } from "bun:test";
import { join } from "node:path";
import { createRouter } from "@solidjs/router";
import { createComponent, render } from "@solidjs/web";
import { flush } from "solid-js";
import { after, mount } from "./mount";

const SRC = join(import.meta.dir, "..", "..", "..", "src");

// The page's routes come of Vite's plugin, so the one page stands here for them.
mock.module(join(SRC, "router.ts"), () => ({
  Router: createRouter({
    routes: [{ path: "/", component: () => createComponent(FilePage, {}) }],
  }),
}));

const { default: App } = await import("../../../src/App");
const { default: FilePage } = await import("../../../src/routes/index");

const KEPT = "GET /api/events, with work kept, then 10 seconds with nothing told";

afterEach(() => {
  jest.useRealTimers();
});

// Both the file list and the kept file's finding ask for the repository's files.
async function filesCome(): Promise<void> {
  await after(() => {
    for (let each = 0; each < 2; each++) answerRead({ paths: ["README.md"] }, "/api/tree");
  });
}

// Shows the page with the file that the server kept, against a server that then stops and comes back.
// The page tries again 2 seconds after the link ends, which the case lets pass by the fake clock, so
// it renders the page and settles by that clock until then.
async function followUntilStopped() {
  replyThenStop(KEPT);
  reply(KEPT);
  jest.useFakeTimers();
  const page = document.createElement("div");
  document.body.append(page);
  const dispose = render(() => createComponent(App, {}), page);
  const pass = async () => {
    flush();
    await settleOnFakeClock();
    flush();
  };
  await pass();
  answerRead({ paths: ["README.md"] }, "/api/tree");
  answerRead({ paths: ["README.md"] }, "/api/tree");
  await pass();
  answerRead({ lines: [] }, "/api/file");
  await pass();
  const leave = () => {
    dispose();
    page.remove();
  };
  return { page, pass, leave };
}

const jsonOf = (body: string): unknown => JSON.parse(body);

const named = (page: HTMLElement, label: string) =>
  [...page.querySelectorAll<HTMLElement>("button")].find((button) =>
    button.getAttribute("aria-label")?.startsWith(label),
  );

test("Given a page before its link stands, when it shows, then its header alone shows, with its name", async () => {
  const resume = replyHeldBefore(KEPT, "ready");
  reply(KEPT);
  const page = await mount(() => createComponent(App, {}));
  const before = [page.querySelector("h1")?.textContent, page.querySelector("main")];
  resume();
  expect(before).toEqual(["spot", null]);
});

test("Given a server that kept the work, when the page connects, then it shows where the user stood in the language they picked, which the document names", async () => {
  reply(KEPT);
  const page = await mount(() => createComponent(App, {}));
  await filesCome();
  const { view } = readyIn(KEPT);
  expect([
    document.documentElement.lang,
    page.querySelector("main") !== null,
    location.search,
    view.picked,
  ]).toEqual(["ja", true, "?path=README.md", "README.md"]);
});

test("Given the user changed the language and hid the file list while the link was lost, when the server's next run says it's ready with what it kept before, then the page keeps its own, sends them, and reads again", async () => {
  const { page, pass, leave } = await followUntilStopped();
  const press = async (label: string) => {
    named(page, label)?.click();
    flush();
    await pass();
  };
  await press("Language");
  await press("言語");
  await press("Hide file list");
  asked.length = 0;
  jest.advanceTimersByTime(2000);
  await pass();
  jest.useRealTimers();
  await after(() => {});
  const readAgain = asked.filter(({ method }) => method === "GET").map(({ path }) => path);
  answerRead({ paths: ["README.md"] }, "/api/tree");
  answerRead({ lines: [] }, "/api/file");
  await after(() => {});
  const sent = asked
    .filter(({ method }) => method !== "GET")
    .map(({ path, body }) => [path, jsonOf(body ?? "{}")]);
  leave();
  expect(document.documentElement.lang).toBe("en");
  expect(readAgain).toContain("/api/file?path=README.md");
  expect(sent).toContainEqual(["/api/preferences", expect.objectContaining({ language: "en" })]);
  expect(sent).toContainEqual([
    "/api/preferences",
    expect.objectContaining({ filesHidden: true, lane: 320, files: 240 }),
  ]);
  expect(sent.map(([path]) => path)).toContain("/api/view");
});

const radio = (page: HTMLElement, name: string) =>
  [...page.querySelectorAll<HTMLElement>('[role="radio"]')].find(
    (each) => each.textContent === name,
  );

test("Given the link lost with the files and a file shown, when it comes back and none of what the page reads again has answered, then the header no longer says the link is lost", async () => {
  const { page, pass, leave } = await followUntilStopped();
  const status = () => page.querySelector('[role="status"]')?.textContent;
  const before = status();
  asked.length = 0;
  jest.advanceTimersByTime(2000);
  await pass();
  const after = [status(), asked.some(({ path }) => path === "/api/tree")];
  jest.useRealTimers();
  leave();
  expect([before, after]).toEqual(["切断済み", ["", true]]);
});

test("Given a file shown, when the user turns to PR and the pull request isn't read yet, then PR shows chosen and the file list says it's loading", async () => {
  reply(KEPT);
  const page = await mount(() => createComponent(App, {}));
  await filesCome();
  await after(() => answerRead({ lines: [] }, "/api/file"));
  await after(() => radio(page, "PR")?.click());
  const nav = page.querySelector("nav");
  expect([radio(page, "PR")?.getAttribute("aria-checked"), nav?.textContent]).toEqual([
    "true",
    "ファイルを読み込み中",
  ]);
});
