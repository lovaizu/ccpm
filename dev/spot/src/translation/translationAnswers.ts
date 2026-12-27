// How a passage and a file's names are asked of the session, and how each answer ends.
import { readByServer } from "../../../../plugins/spot/contract/message";
import {
  type Name,
  namesCameOf,
  type NamesAsked,
  type PassageAsked,
  passageEndedOf,
} from "../../../../plugins/spot/contract/translation";
import type { Ask } from "../app/commands";
import type { Words } from "../i18n/words";
import type { HowEnded, Reply } from "./passageReply";

export async function askForNames(ask: Ask, asked: NamesAsked): Promise<Name[]> {
  return namesCameOf(await ask({ command: "names", params: asked }));
}

/** `toTell` is what the user should know of an answer that didn't end whole. */
type PassageAnswer = { ended: HowEnded; toTell?: Error | undefined };

/** `reply` takes each part before `onPart` hears of it. */
export async function askForPassage(
  { ask, isLost, t }: { ask: Ask; isLost: () => boolean; t: Words },
  asked: PassageAsked,
  reply: Reply,
  onPart: () => void,
): Promise<PassageAnswer> {
  try {
    const result = await ask(
      { command: "passage", params: asked },
      {
        onPart: (part) => {
          reply.take(part);
          onPart();
        },
      },
    );
    const badly = (why: string) => t("notice.badTranslation", why);
    const { unreadable } = readByServer(passageEndedOf, result, badly);
    return unreadable === undefined
      ? { ended: "whole" }
      : { ended: "unreadable", toTell: new Error(badly(unreadable)) };
  } catch (error) {
    /* istanbul ignore if -- ask() and each check of its result throw Error alone */
    if (!(error instanceof Error)) throw error;
    // Where the link to the session ended, the page has told why.
    return { ended: "cut", toTell: isLost() ? undefined : error };
  }
}
