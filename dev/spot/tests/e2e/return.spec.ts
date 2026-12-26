import { RETURN } from "./case";
import { exchangeOf, expect, expectStand, openReadmeSource, send, test } from "./harness";

const [COMMENT] = RETURN.messages;

test(RETURN.title, async ({ page, spot }) => {
  const thread = page.getByRole("region", { name: "Thread on line 5", exact: true });
  const lost = page.getByRole("status").filter({ hasText: "Disconnected" });

  await openReadmeSource(page, spot);
  await spot.did("press line 5", () =>
    page.getByRole("button", { name: "Line 5", exact: true }).click(),
  );
  await spot.did("write the comment and send it", () =>
    send(page.getByRole("textbox", { name: "Comment on line 5" }), COMMENT.params.comment),
  );
  await spot.then("the comment shows Doing", () => expectStand(exchangeOf(thread, 0), "Doing"));
  await spot.did("stop the server and start it on the same port", async () => {
    await spot.stopServer();
    await expect(lost).toBeVisible();
    return spot.startServer();
  });
  await spot.then("the first page links again and shows the thread still Doing", async () => {
    await expect(lost).toHaveCount(0);
    await expect(page.getByRole("status").filter({ hasText: "Connecting" })).toHaveCount(0);
    return expectStand(exchangeOf(thread, 0), "Doing");
  });
  const second = await page.context().newPage();
  await spot.did("open the address in a new tab", async () => {
    await second.goto(spot.url);
  });
  await spot.then("the new tab shows the same file as source with the thread open", async () => {
    await expect(second.getByRole("heading", { level: 2, name: "README.md" })).toBeVisible();
    await expect(second.getByRole("radio", { name: "Source" })).toBeChecked();
    const shown = second.getByRole("region", { name: "Thread on line 5", exact: true });
    await expect(shown).toBeVisible();
    return expectStand(exchangeOf(shown, 0), "Doing");
  });
});
