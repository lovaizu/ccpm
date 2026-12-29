import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Locator, Page } from "@playwright/test";
import { PR_HTML } from "./case";
import { exchangeOf, expect, expectBeside, expectStand, send, test } from "./harness";
import { openFile, WINDOW_WITH_ROOM_BESIDE_EACH_LINE } from "./screens";

const [COMMENT, SECOND] = PR_HTML.messages;
const PATH = COMMENT.params.path;
const PARAGRAPH = "Clean ends for every text file that you keep.";
const COMMANDS = "pipx install tidy";
const LAST_COMMAND = "tidy notes.txt";
const STYLE = "a { color:";

async function expectMarkedAlone(page: Page, part: Locator) {
  const marks = page.frameLocator("iframe").locator("spot-mark");
  await expect(part).toBeVisible();
  await expect(marks).toHaveCount(1);
  await expect(marks).toHaveCSS("outline-style", "solid");
  await expect.poll(async () => marks.boundingBox()).toEqual(await part.boundingBox());
  return { marked: await part.innerText() };
}

test.use({ viewport: WINDOW_WITH_ROOM_BESIDE_EACH_LINE });

test(PR_HTML.title, async ({ page, spot }) => {
  const lines = readFileSync(join(spot.project, PATH), "utf-8").split("\n");
  const lineOf = (text: string) => lines.findIndex((each) => each.includes(text)) + 1;
  const line = lineOf(PARAGRAPH);
  const [start, end] = [lineOf(COMMANDS), lineOf(LAST_COMMAND)];
  const frame = page.frameLocator("iframe");
  const named = `line ${line} of the new side`;
  const commandsNamed = `lines ${start}-${end} of the new side`;
  const thread = page.getByRole("region", { name: `Thread on ${named}` });
  const secondThread = page.getByRole("region", { name: `Thread on ${commandsNamed}` });
  const changes = page.getByRole("group", { name: "Changes" });
  const onlyInSource = changes.getByRole("button", { name: "1 only in Source" });
  const addedLine = (text: string) =>
    page.locator('[data-content] > [data-line-type="change-addition"]', { hasText: text });
  const beside = async (name: string, at: number) => {
    const number = page.locator(
      `[data-gutter] > [data-column-number="${at}"]:not([data-line-type="change-deletion"])`,
    );
    return expectBeside(page.getByRole("button", { name: new RegExp(`^${name}`) }), number);
  };

  await spot.did("open the page", async () => {
    await page.goto(spot.url);
  });
  await spot.did("switch to PR", () => page.getByRole("radio", { name: "PR" }).click());
  await spot.did("open docs/slides.html's diff", () => openFile(page, PATH));
  await spot.then("the first slide shows with its changed paragraph alone marked", () =>
    expectMarkedAlone(page, frame.locator("p", { hasText: PARAGRAPH })),
  );
  await spot.did("press Point", () => page.getByRole("button", { name: "Point" }).click());
  await spot.did("pick the marked paragraph", () => frame.getByText(PARAGRAPH).click());
  await spot.did("write the comment on the marked paragraph and send it", () =>
    send(page.getByRole("textbox", { name: `Comment on ${named}` }), COMMENT.params.comment),
  );
  await spot.then(
    "the comment carries the paragraph's line on the new side, and shows Doing",
    async () => {
      const stand = await expectStand(exchangeOf(thread, 0), "Doing");
      const { asked } = await spot.workAt(0);
      expect(asked).toContain(`${PATH}, ${named}`);
      return { stand, asked };
    },
  );
  await spot.did("go to the first change from the header", () =>
    changes.getByRole("button", { name: "3 changes" }).click(),
  );
  await spot.did("go to the next change from the header", () =>
    changes.getByRole("button", { name: "1 of 2 on the page" }).click(),
  );
  await spot.then("the last slide shows with its changed commands alone marked", async () => {
    await expect(changes.getByRole("button", { name: "2 of 2 on the page" })).toBeVisible();
    return expectMarkedAlone(page, frame.locator("pre", { hasText: COMMANDS }));
  });
  await spot.did("press Point again", () => page.getByRole("button", { name: "Point" }).click());
  await spot.did("pick the marked commands", () => frame.getByText(COMMANDS).click());
  await spot.did("write the comment on the marked commands and send it", () =>
    send(page.getByRole("textbox", { name: `Comment on ${commandsNamed}` }), SECOND.params.comment),
  );
  await spot.then(
    "the second comment carries the commands' lines on the new side, and waits",
    async () => ({
      stand: await expectStand(exchangeOf(secondThread, 0), "Waiting"),
      named: commandsNamed,
    }),
  );
  await spot.then("the header tells of one change that shows only in Source", async () => {
    await expect(onlyInSource).toBeVisible();
    return { told: await onlyInSource.innerText() };
  });
  await spot.did("turn to Source from the header", () => onlyInSource.click());
  await spot.then(
    "the source's diff shows the changed style, with each thread beside its lines",
    async () => {
      await expect(page.locator("iframe")).toHaveCount(0);
      await expect(addedLine(STYLE)).toBeVisible();
      await expect(addedLine(PARAGRAPH)).toBeVisible();
      return { offsets: [await beside(named, line), await beside(commandsNamed, end)] };
    },
  );
});
