import { open, setLanguage } from "../../rig";
import { answerRead, asked, bodiesAsked, reply } from "../../browser";
import { expect, test } from "bun:test";
import { after, mountRoute } from "../../mount";
import { answerPieces, replyToTranslation } from "../../translating";

let page: HTMLElement | undefined;

async function show(path: string, lines: string[]): Promise<void> {
  setLanguage("en");
  open();
  reply("POST /api/commands, tree");
  page = (await mountRoute(`/?path=${encodeURIComponent(path)}`)).shown;
  answerRead({ lines }, "/api/file");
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
      asked: [],
    });
  },
);

test("Given a text file translated, when the user picks another text file, then the other shows its lines as written with translation off, and none of it goes to be translated", async () => {
  setLanguage("en");
  open();
  reply("POST /api/commands, tree");
  replyToTranslation(1);
  reply("POST /api/commands, tree");
  const { shown: sheet, history } = await mountRoute("/?path=NOTES");
  page = sheet;
  answerRead({ lines: ["最初のファイルです。"] });
  await after(() => {});
  await after(() => toggle()?.click());
  await answerPieces(0, [1, "最初のファイルです。", "The first file."]);
  asked.length = 0;
  await after(() => history.set({ value: "/?path=logs%2Frun.log" }));
  answerRead({ lines: ["別のファイルです。"] });
  await after(() => {});
  expect(shown()).toEqual({
    lines: ["1別のファイルです。"],
    toggle: ["Translate", "false"],
    switch: false,
    asked: [],
  });
});
