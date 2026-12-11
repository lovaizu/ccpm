// The question of spot's README, asked before a file is open, on spot's real server and page in
// Chromium, with the double of the mod replaying Claude Code's recorded replies.
import { QUESTION } from "./case";
import { expect, expectHandoffAndAnswer, test } from "./harness";
import { replyOf } from "./recorded";

const [ASKED, REPLY] = QUESTION.messages;

test(QUESTION.title, async ({ page, spot }) => {
  const thread = page.getByRole("region", { name: "Thread on your question" });
  const question = replyOf(spot.recording, ASKED.name);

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

  await spot.then("the question's prompt names no file", async () => {
    const prompt = await spot.promptAt(0);
    expect(prompt).toMatch(/^A comment from spot \([0-9a-f-]{36}\):\n\n/);
    return prompt;
  });
  await spot.then(
    "the sentence that hands the question on and the answer show in the question's thread",
    async () => {
      return expectHandoffAndAnswer(thread, question);
    },
  );

  await spot.did("write the reply and send it", async () => {
    const field = thread.getByRole("textbox", { name: "Reply on your question" });
    await field.fill(REPLY.params.comment);
    await field.press("Enter");
  });
  await spot.then("the reply's prompt holds the thread so far", async () => {
    const prompt = await spot.promptAt(1);
    expect(prompt).toMatch(/^A reply from spot \([0-9a-f-]{36}\):\n\n/);
    // The question and the answer that the page showed for it, in that order, after the reply.
    const so = prompt.indexOf("The thread that this reply follows reads so far");
    const asked = prompt.indexOf(`<comment>\n${ASKED.params.comment}\n</comment>`, so);
    expect(so).toBeGreaterThan(prompt.indexOf(REPLY.params.comment));
    expect(asked).toBeGreaterThan(so);
    expect(prompt.indexOf(`<answer>\n${question.answer}\n</answer>`, asked)).toBeGreaterThan(asked);
    return prompt;
  });
  await spot.then(
    "the sentence that hands the reply on and its answer show in the question's thread",
    async () => {
      return expectHandoffAndAnswer(thread, replyOf(spot.recording, REPLY.name));
    },
  );
});
