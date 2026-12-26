// A file as the page shows it, its lines as the server answers them, in English, and again as
// Claude Code changes it.
import { answerRead } from "../../browser";
import { after, mountRoute } from "../../mount";
import { markChanged, open, setLanguage } from "../../rig";
import { replyToTranslation } from "../../translating";

/** `passages` is how many the case has the page send to be translated. */
export async function showFile(path: string, lines: string[], passages = 0): Promise<HTMLElement> {
  setLanguage("en");
  open();
  replyToTranslation(passages);
  const { shown } = await mountRoute(`/?path=${encodeURIComponent(path)}`);
  answerRead({ lines }, "/api/file");
  await after(() => {});
  return shown;
}

export async function changeFile(path: string, lines: string[]): Promise<void> {
  await after(() => markChanged(path));
  answerRead({ lines }, "/api/file");
  await after(() => {});
}
