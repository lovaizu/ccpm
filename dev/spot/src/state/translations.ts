// What the page knows of the translations of a file's prose into the language that it shows: each
// block that Haiku has put into a language through the mod, and which blocks wait for it, so that
// a block goes to Haiku once in each language while the page stays open.
// TODO(rn@ccpm): keep each block's translation beyond the page's life, so that reopening a file in
// a page opened again, or editing it, translates only the blocks that changed.
import { createStore } from "solid-js";
import { language, type LanguageName, t } from "../i18n/language";
import { ask } from "./commands";
import { showError } from "./notices";

// At most this many blocks go to Haiku at once, in the order the page reads them, the first ones
// down the file first, so that the top of the file reads in the page's language soonest and the
// blocks of a long file come in no burst that the API's rate limit turns away.
const AT_ONCE = 8;

type Block = { key: string; source: string; to: LanguageName };

const [translated, setTranslated] = createStore<Record<string, string>>({});
// Each block asked for, in each language, whether it waits, runs, came, or failed.
const asked = new Set<string>();
const waiting: Block[] = [];
let running = 0;
// Each reason that a translation failed that the user has heard, as every block of a file fails
// alike, such as where the link to the session ended.
const told = new Set<string>();

function textOf(result: unknown): string {
  const text = (result as Record<string, unknown> | null)?.text;
  if (typeof text !== "string") throw new Error(t("notice.noText", "translate", "text"));
  return text;
}

async function translate(block: Block): Promise<void> {
  try {
    const text = textOf(await ask("translate", { text: block.source, language: block.to }));
    setTranslated((draft) => {
      draft[block.key] = text;
    });
  } catch (error) {
    /* istanbul ignore if -- ask() and textOf() throw Error alone */
    if (!(error instanceof Error)) throw error;
    // The block stays as written.
    if (told.has(error.message)) return;
    told.add(error.message);
    showError(error);
  }
}

function startWaiting(): void {
  while (running < AT_ONCE) {
    const block = waiting.shift();
    if (block === undefined) return;
    running += 1;
    void translate(block).finally(() => {
      running -= 1;
      startWaiting();
    });
  }
}

/**
 * Gives, tracked, the translation of `source`, the Markdown of a block of a file's prose, into the
 * language in use, as Haiku gave it, or undefined until it has come, or where it failed. The first
 * time that a block is read in a language, it goes to Haiku, after the blocks read before it, at
 * most 8 at a time; where its translation fails, the page notifies the user of why, once for each
 * reason.
 */
export function translationOf(source: string): string | undefined {
  const to = language();
  const key = `${to}\n${source}`;
  if (!asked.has(key)) {
    asked.add(key);
    waiting.push({ key, source, to });
    startWaiting();
  }
  return translated[key];
}
