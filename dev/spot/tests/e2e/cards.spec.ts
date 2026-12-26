import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CARDS } from "./case";
import { exchangeOf, expect, expectDone, send, test } from "./harness";
import { openFile } from "./screens";

const [PYTHON, PICK, SLIDES] = CARDS.messages;
const RECOMMENDED = PICK.params.comment;

test(CARDS.title, async ({ page, spot }) => {
  const thread = page.getByRole("region", { name: "Thread on line 7", exact: true });
  const onSlide = page.getByRole("region", { name: "Thread on lines 31-32", exact: true });
  const card = thread.getByRole("region", { name: "Claude Code's question" });
  const permission = onSlide.getByRole("region", { name: "Claude Code's permission request" });
  const fileOf = (path: string) => readFileSync(join(spot.project, path), "utf-8");

  await spot.did("open the page", async () => {
    await page.goto(spot.url);
  });
  await spot.did("open README.md", () => openFile(page, "README.md"));
  await spot.did("press the paragraph on line 7", () =>
    page.getByRole("main").getByText("Install tidy with pip:", { exact: true }).click(),
  );
  await spot.did("write the comment and send it", () =>
    send(page.getByRole("textbox", { name: "Comment on line 7" }), PYTHON.params.comment),
  );
  await spot.then("the card shows in the thread with its recommended option", async () => {
    const option = card.getByRole("radio", { name: new RegExp(`^${RECOMMENDED}`) });
    await expect(option).toBeVisible();
    await expect(card.getByText("Recommended")).toBeVisible();
    return RECOMMENDED;
  });
  await spot.did("pick the recommended option and send it", async () => {
    await card.getByRole("radio", { name: new RegExp(`^${RECOMMENDED}`) }).check();
    await card.getByRole("button", { name: "Send answer" }).click();
  });
  await spot.then("the reply names the option, and shows Done", async () => {
    const done = await expectDone(exchangeOf(thread, 1), spot.workOf(PICK.name));
    await expect(exchangeOf(thread, 1)).toContainText(RECOMMENDED);
    return done;
  });
  await spot.then("the fix shows in README.md", async () => {
    const line = fileOf("README.md").split("\n")[6] ?? "";
    expect(line).toContain(RECOMMENDED);
    await expect(page.locator("main").getByText(line, { exact: true })).toBeVisible();
    return line;
  });
  await spot.did("open docs/slides.html", () => openFile(page, "docs/slides.html"));
  await spot.did("show its source", () => page.getByRole("radio", { name: "Source" }).click());
  await spot.did("press lines 31-32", async () => {
    await page.getByRole("button", { name: "Line 31", exact: true }).click();
    await page
      .getByRole("button", { name: "Line 32", exact: true })
      .click({ modifiers: ["Shift"] });
  });
  await spot.did("write the comment on the slide and send it", () =>
    send(page.getByRole("textbox", { name: "Comment on lines 31-32" }), SLIDES.params.comment),
  );
  await spot.then("the permission card shows in the slide's thread", async () => {
    await expect(permission.getByRole("button", { name: "Allow" })).toBeVisible();
    return "Claude Code asks to use Edit";
  });
  await spot.did("press Allow", () => permission.getByRole("button", { name: "Allow" }).click());
  await spot.then("the permission card ends as allowed", async () => {
    await expect(permission.getByText("You allowed it here.")).toBeVisible();
    return "allowed";
  });
  await spot.then("the slide's fix shows", async () => {
    const done = await expectDone(exchangeOf(onSlide, 0), spot.workOf(SLIDES.name));
    const fixed = fileOf("docs/slides.html").includes("tidy --check notes.txt</pre>");
    expect(fixed).toBe(true);
    await expect(page.locator("main")).toContainText("tidy --check notes.txt</pre>");
    return done;
  });
});
