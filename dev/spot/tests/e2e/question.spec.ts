import { QUESTION } from "./case";
import { exchangeOf, expect, expectDone, expectToItsWorker, send, test } from "./harness";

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
    () => expectDone(exchangeOf(thread, 0), spot.workOf(ASKED.name)),
  );

  await spot.did("write the reply and send it", () =>
    send(thread.getByRole("textbox", { name: "Reply on your question" }), REPLY.params.comment),
  );
  await spot.then("the reply goes to the worker of the question's thread", () =>
    expectToItsWorker(spot, REPLY.name),
  );
  await spot.then(
    "the reply's first word and result show in the question's thread, and the reply shows Done",
    () => expectDone(exchangeOf(thread, 1), spot.workOf(REPLY.name)),
  );

  await spot.did("press Clear comments and agree", async () => {
    await page.getByRole("button", { name: "Clear comments" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Clear comments" }).click();
  });
  await spot.then("Clear comments takes the thread off the page", async () => {
    // A folded thread is hidden from its role, so the comment's own words stand for the thread.
    const asked = page.getByText(ASKED.params.comment);
    await expect(asked).toHaveCount(0);
    // What the server keeps, as a reload shows it, once the files and so the threads have come.
    await page.reload();
    await expect(page.getByRole("treeitem").first()).toBeVisible();
    await expect(asked).toHaveCount(0);
    return { threads: 0 };
  });
});
