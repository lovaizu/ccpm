import { readFileSync } from "node:fs";
import { join } from "node:path";
import { HTML_FILE } from "./case";
import { exchangeOf, expect, expectStand, send, test } from "./harness";
import { openFile } from "./screens";

const [COMMENT] = HTML_FILE.messages;
const PATH = COMMENT.params.path;
const PARAGRAPH = "Clean ends for your text files.";

test(HTML_FILE.title, async ({ page, spot }) => {
  const lines = readFileSync(join(spot.project, PATH), "utf-8").split("\n");
  const line = lines.findIndex((each) => each.includes(PARAGRAPH)) + 1;
  const thread = page.getByRole("region", { name: `Thread on line ${line}`, exact: true });

  await spot.did("open the page", async () => {
    await page.goto(spot.url);
  });
  await spot.did("open docs/slides.html", () => openFile(page, PATH));
  await spot.did("press Point", () => page.getByRole("button", { name: "Point" }).click());
  await spot.did("pick the first slide's paragraph", () =>
    page.frameLocator("iframe").getByText(PARAGRAPH).click(),
  );
  await spot.did("write the comment and send it", () =>
    send(page.getByRole("textbox", { name: `Comment on line ${line}` }), COMMENT.params.comment),
  );
  await spot.then(
    "the thread names the paragraph's line, and the comment shows Doing",
    async () => {
      const stand = await expectStand(exchangeOf(thread, 0), "Doing");
      const { asked } = await spot.workAt(0);
      expect(asked).toContain(`${PATH}, line ${line}`);
      return { stand, asked };
    },
  );
  await spot.did("press Stop", () =>
    thread.getByRole("button", { name: "Stop", exact: true }).click(),
  );
  await spot.then("the thread says that the work was stopped", async () => {
    await expect(thread.getByText("You stopped Claude Code's work on this.")).toBeVisible();
    return "stopped";
  });
});
