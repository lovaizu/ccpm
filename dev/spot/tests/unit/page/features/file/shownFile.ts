// A file as FileView shows it, its lines as the server answers them, in English, and again as
// Claude Code changes it.
import { commandIdAt, reply, replyTimes } from "../../browser";
import { createRouter, memoryHistory } from "@solidjs/router";
import { createComponent } from "@solidjs/web";
import { setLanguage } from "../../../../../src/i18n/language";
import { open, settle as settleResult } from "../../../../../src/state/commands";
import { markChanged } from "../../../../../src/state/files";
import FilePage from "../../../../../src/routes/index";
import { after, mount } from "../../mount";

/**
 * On the page's route, as a rendered Markdown file reads the address for its links. `later` is how
 * many commands the case has the page send after it asks for the file.
 */
export async function showFile(path: string, lines: string[], later = 0): Promise<HTMLElement> {
  setLanguage("en");
  open();
  replyTimes("POST /api/commands, tree", 1 + later);
  const history = memoryHistory(`/?path=${encodeURIComponent(path)}`);
  const Router = createRouter({ routes: [{ path: "/", component: FilePage }], history });
  const page = await mount(() => createComponent(Router, {}));
  settleResult(commandIdAt(-1), { lines });
  await after(() => {});
  return page;
}

export async function changeFile(path: string, lines: string[]): Promise<void> {
  reply("POST /api/commands, tree");
  await after(() => markChanged(path));
  settleResult(commandIdAt(-1), { lines });
  await after(() => {});
}
