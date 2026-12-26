// A file as FileView shows it, its lines as the server answers them, in English, and again as
// Claude Code changes it.
import { commandIdAt, reply } from "../../browser";
import { createRouter, memoryHistory } from "@solidjs/router";
import { createComponent } from "@solidjs/web";
import { setLanguage } from "../../../../../src/i18n/language";
import { open, settle as settleResult } from "../../../../../src/state/commands";
import { markChanged } from "../../../../../src/state/files";
import FilePage from "../../../../../src/routes/index";
import { after, mount } from "../../mount";
import { replyToTranslation } from "../../translating";

/**
 * On the page's route, as a rendered Markdown file reads the address for its links. `passages` is
 * how many the case has the page send to be translated.
 */
export async function showFile(path: string, lines: string[], passages = 0): Promise<HTMLElement> {
  setLanguage("en");
  open();
  reply("POST /api/commands, tree");
  replyToTranslation(passages);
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
