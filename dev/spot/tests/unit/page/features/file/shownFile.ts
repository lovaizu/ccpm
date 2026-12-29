import { answerRead } from "../../browser";
import { after, mountRoute } from "../../mount";
import { markChanged, open, setLanguage } from "../../rig";
import { replyToTranslation } from "../../translating";

export async function showFile(
  path: string,
  lines: string[],
  passageCount = 0,
): Promise<HTMLElement> {
  setLanguage("en");
  open();
  replyToTranslation(passageCount);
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
