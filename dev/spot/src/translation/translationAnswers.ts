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

type PassageAnswer = { ended: HowEnded; toTell?: Error | undefined };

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
    return { ended: "cut", toTell: isLost() ? undefined : error };
  }
}
