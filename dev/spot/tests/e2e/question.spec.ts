// The question of spot's README, asked before a file is open, on spot's real server and page in
// Chromium, with the double of the mod replaying the recorded work of spot's workers.
import { QUESTION } from "./case";
import {
  exchangeOf,
  expect,
  expectToItsWorker,
  expectMessages,
  expectStand,
  test,
} from "./harness";
import { workOf } from "./recorded";

const [ASKED, REPLY] = QUESTION.messages;

test(QUESTION.title, async ({ page, spot }) => {
  const thread = page.getByRole("region", { name: "Thread on your question" });

  await spot.did("open the page", async () => {
    await page.goto(spot.url);
  });
  await spot.did("press Ask Claude Code", () =>
    page.getByRole("button", { name: "Ask Claude Code" }).click(),
  );
  await spot.did("write the question and send it", async () => {
    const field = page.getByRole("textbox", { name: "Ask Claude Code" });
    await field.fill(ASKED.params.comment);
    // The key that sends, as the hint under the field names it once the page has read Claude
    // Code's keys, which a user takes longer to reach the field than the page takes to read.
    await expect(page.getByText("to send")).toBeVisible();
    await field.press("Enter");
  });

  await spot.then(
    "the question's first word and result show in its thread, and the question shows Done",
    async () => {
      const stand = await expectStand(exchangeOf(thread, 0), "Done");
      const work = workOf(spot.recording, ASKED.name);
      return { stand, messages: await expectMessages(exchangeOf(thread, 0), work) };
    },
  );

  await spot.did("write the reply and send it", async () => {
    const field = thread.getByRole("textbox", { name: "Reply on your question" });
    await field.fill(REPLY.params.comment);
    await field.press("Enter");
  });
  await spot.then("the reply goes to the worker of the question's thread", () =>
    expectToItsWorker(spot, REPLY.name),
  );
  await spot.then(
    "the reply's first word and result show in the question's thread, and the reply shows Done",
    async () => {
      const stand = await expectStand(exchangeOf(thread, 1), "Done");
      const work = workOf(spot.recording, REPLY.name);
      return { stand, messages: await expectMessages(exchangeOf(thread, 1), work) };
    },
  );
});
