import { renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { DRAFT } from "./case";
import { expect, openReadmeSource, send, test } from "./harness";
import { openFile } from "./screens";

const [COMMENT] = DRAFT.messages;
const { path, comment } = COMMENT.params;
const HALF = comment.slice(0, 11);

test(DRAFT.title, async ({ page, spot }) => {
  const form = page.getByRole("textbox", { name: "Comment on line 7" });
  const thread = page.getByRole("region", { name: "Thread on line 7", exact: true });
  const press = () => page.getByRole("button", { name: "Line 7", exact: true }).click();
  // A file where the folder was, as a folder's mode doesn't stop a test that runs as root.
  const kept = join(spot.project, ".spot");
  const aside = join(spot.project, ".spot-aside");

  await openReadmeSource(page, spot);
  await spot.did("press line 7", press);
  await spot.did("write half the comment", () => form.fill(HALF));
  await spot.did("open src/tidy/cli.py", () => openFile(page, "src/tidy/cli.py"));
  await spot.did("open README.md again", () => openFile(page, path));
  await spot.did("press line 7 again", press);
  await spot.then("the form holds the text", async () => {
    await expect(form).toHaveValue(HALF);
    return form.inputValue();
  });
  await spot.did("make .spot/ unwritable and send it", async () => {
    renameSync(kept, aside);
    writeFileSync(kept, "");
    await send(form, comment);
  });
  await spot.then("the form keeps the text and says why, and no thread shows", async () => {
    const why = page.getByText("the change can't be kept");
    await expect(why.first()).toBeVisible();
    await expect(form).toHaveValue(comment);
    await expect(thread).toHaveCount(0);
    return why.first().textContent();
  });
  await spot.did("make .spot/ writable and send it again", async () => {
    rmSync(kept);
    renameSync(aside, kept);
    await form.press("Enter");
  });
  await spot.then("the comment's thread shows", async () => {
    await expect(thread).toContainText(comment);
    await expect(form).toHaveCount(0);
    return thread.textContent();
  });
});
