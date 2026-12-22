import { asked, bodiesAsked, commandIdAt, reply } from "../../browser";
import { expect, test } from "bun:test";
import { createRouter, memoryHistory } from "@solidjs/router";
import { createComponent } from "@solidjs/web";
import FileView from "../../../../../src/features/file/FileView";
import { setLanguage } from "../../../../../src/i18n/language";
import { open, settle as settleResult } from "../../../../../src/state/commands";
import FilePage from "../../../../../src/routes/index";
import { after, mount } from "../../mount";

let page: HTMLElement | undefined;

// The page asks for the file's lines first, then for the translation of its one run.
const RUN = 1;

async function show(path: string, lines: string[]): Promise<void> {
  setLanguage("en");
  open();
  reply("POST /api/commands, tree");
  page = await mount(() => createComponent(FileView, { path, onClose: () => {} }));
  settleResult(commandIdAt(0), { lines });
  await after(() => {});
}

const toggle = () => page?.querySelector<HTMLElement>('[data-slot="toggle"]') ?? null;

function shown() {
  return {
    lines: [...(page?.querySelectorAll("li") ?? [])].map((each) => each.textContent),
    toggle: [toggle()?.textContent, toggle()?.getAttribute("aria-pressed")],
    switch: page?.querySelector('[role="radio"]') !== null,
    asked: bodiesAsked(),
  };
}

test.each(["docs/notes.txt", "logs/run.log", "NOTES"])(
  "Given the text file %s in Japanese picked, when the page shows it, then its lines show as written with translation off and no switch of the view, and none goes to be translated",
  async (path) => {
    await show(path, ["一行目と", "二行目です。"]);
    expect(shown()).toEqual({
      lines: ["1一行目と", "2二行目です。"],
      toggle: ["Translate", "false"],
      switch: false,
      asked: [{ command: "file", params: { path } }],
    });
  },
);

test("Given a text file translated, when the user picks another text file, then the other shows its lines as written with translation off, and none of it goes to be translated", async () => {
  setLanguage("en");
  open();
  reply("POST /api/commands, tree", "POST /api/commands, tree", "POST /api/commands, tree");
  const history = memoryHistory("/?path=NOTES");
  const Router = createRouter({ routes: [{ path: "/", component: FilePage }], history });
  page = await mount(() => createComponent(Router, {}));
  settleResult(commandIdAt(0), { lines: ["最初のファイルです。"] });
  await after(() => {});
  await after(() => toggle()?.click());
  settleResult(commandIdAt(RUN), {
    translations: [
      { lineNumber: 1, prose: "最初のファイルです。", translation: "The first file." },
    ],
  });
  await after(() => {});
  asked.length = 0;
  await after(() => history.set({ value: "/?path=logs%2Frun.log" }));
  settleResult(commandIdAt(2), { lines: ["別のファイルです。"] });
  await after(() => {});
  expect(shown()).toEqual({
    lines: ["1別のファイルです。"],
    toggle: ["Translate", "false"],
    switch: false,
    asked: [{ command: "file", params: { path: "logs/run.log" } }],
  });
});
