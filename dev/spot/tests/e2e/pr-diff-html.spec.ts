import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Locator, Page } from "@playwright/test";
import { PR_HTML } from "./case";
import { exchangeOf, expect, expectBeside, expectStand, send, test } from "./harness";
import { openFile } from "./screens";

const [COMMENT] = PR_HTML.messages;
const PATH = COMMENT.params.path;
const PARAGRAPH = "Clean ends for every text file that you keep.";
const COMMANDS = "pipx install tidy";

async function expectMarkedAlone(page: Page, part: Locator) {
  const marks = page.frameLocator("iframe").locator("spot-mark");
  await expect(part).toBeVisible();
  await expect(marks).toHaveCount(1);
  await expect(marks).toHaveCSS("outline-style", "solid");
  await expect.poll(async () => marks.boundingBox()).toEqual(await part.boundingBox());
  return { marked: await part.innerText() };
}

test(PR_HTML.title, async ({ page, spot }) => {
  const lines = readFileSync(join(spot.project, PATH), "utf-8").split("\n");
  const line = lines.findIndex((each) => each.includes(PARAGRAPH)) + 1;
  const frame = page.frameLocator("iframe");
  const named = `line ${line} of the new side`;
  const thread = page.getByRole("region", { name: `Thread on ${named}` });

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
  await spot.did("turn to the last slide", async () => {
    await frame.locator("h1").click();
    await page.keyboard.press("ArrowRight");
    await expect(frame.getByRole("heading", { name: "What it trims" })).toBeVisible();
    await page.keyboard.press("ArrowRight");
  });
  await spot.then("the last slide shows with its changed commands alone marked", () =>
    expectMarkedAlone(page, frame.locator("pre", { hasText: COMMANDS })),
  );
  await spot.did("show its source", () => page.getByRole("radio", { name: "Source" }).click());
  await spot.then(
    "the source's diff shows, with the thread beside the paragraph's line",
    async () => {
      await expect(page.locator("iframe")).toHaveCount(0);
      await expect(
        page.locator('[data-content] > [data-line-type="change-addition"]', { hasText: PARAGRAPH }),
      ).toBeVisible();
      const number = page.locator(
        `[data-gutter] > [data-column-number="${line}"][data-line-type="change-addition"]`,
      );
      const row = page.getByRole("button", { name: new RegExp(`^${named}`) });
      return { line, offset: await expectBeside(row, number) };
    },
  );
});
