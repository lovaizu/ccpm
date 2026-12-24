// How a passage and a file's names are asked of the session, and how each answer ends, whole or
// short of what was asked.
import {
  type NamesAsked,
  type PassageAsked,
  passageEndedOf,
} from "../../../../plugins/spot/server/passage";
import { type Name, namesCameOf } from "../../../../plugins/spot/server/translationReply";
import { readByServer } from "../api/server";
import { t } from "../i18n/language";
import { ask, link } from "./commands";
import type { HowEnded, Reply } from "./passageReply";

export async function askForNames(asked: NamesAsked): Promise<Name[]> {
  return namesCameOf(await ask("names", asked));
}

/** `toTell` is what the user should know of an answer that falls short. */
type PassageAnswer = { ended: HowEnded; toTell: Error | undefined };

/** `reply` takes each part before `onPart` hears of it. */
export async function askForPassage(
  asked: PassageAsked,
  reply: Reply,
  onPart: () => void,
): Promise<PassageAnswer> {
  try {
    const result = await ask("passage", asked, {
      onPart: (part) => {
        reply.take(part);
        onPart();
      },
    });
    const badly = (why: string) => t("notice.badTranslation", why);
    const { unreadable } = readByServer(passageEndedOf, result, badly);
    return unreadable === undefined
      ? { ended: "whole", toTell: reply.lack() }
      : { ended: "unreadable", toTell: new Error(badly(unreadable)) };
  } catch (error) {
    /* istanbul ignore if -- ask() and each check of its result throw Error alone */
    if (!(error instanceof Error)) throw error;
    // Where the link to the session ended, session.ts has told why.
    return { ended: "cut", toTell: link() === "lost" ? undefined : error };
  }
}
