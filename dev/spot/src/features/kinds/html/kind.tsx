import { toast } from "@ui-sdk/solid/toast";
import { createSignal, onSettled, Show } from "solid-js";
import Toggle from "../../../elements/Toggle";
import { useWordsOf } from "../../../i18n/words";
import type { LineRange } from "../../../../../../plugins/spot/contract/thread";
import { htmlProse } from "../../prose/fileProse";
import type { Body, Kind } from "../../sheet/kind";
import { createRenderedTranslation } from "../../prose/renderedTranslation";
import { translatesDiff } from "../../prose/translatedSource";
import FileHtml from "./FileHtml";
import { partOf, spanOf, type Part } from "./htmlLines";
import type { DrawnText, Translated } from "../../../../../../plugins/spot/contract/picker";
import { words } from "./words";

const HTML_EXTENSION = /\.html?$/i;

type Say = ReturnType<typeof useWordsOf<(typeof words)["en"]>>;

function openFormOnPart(
  say: Say,
  onPick: (range: LineRange) => void,
  part: Part,
  text?: string,
): void {
  if (part.kind === "lines") onPick({ ...part.range, ...(text !== undefined && { text }) });
  else if (part.kind === "changed") toast.info(say("pickedChanged"));
  else toast.info(say("pickedOutside"));
}

function withNew(before: DrawnText[], texts: DrawnText[]): DrawnText[] {
  const known = new Set(before.map(({ text }) => text));
  return [...before, ...texts.filter(({ text }) => !known.has(text))];
}

export const html: Kind = {
  takes: (path) => HTML_EXTENSION.test(path),
  file: (handed) => {
    const say = useWordsOf(words);
    const [pointing, setPointing] = createSignal(() => {
      handed.rendered();
      return false;
    });
    const stopPointingOnEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPointing(false);
    };
    onSettled(() => {
      document.addEventListener("keydown", stopPointingOnEsc);
      return () => document.removeEventListener("keydown", stopPointingOnEsc);
    });
    const [texts, setTexts] = createSignal<DrawnText[]>([]);
    const { translation, parts } = createRenderedTranslation(handed, () =>
      htmlProse(handed.path, texts()),
    );
    const translations = (): Translated[] =>
      texts().flatMap(({ text }) => {
        const translated = translation()?.of(text);
        return translated === undefined ? [] : [{ text, translation: translated }];
      });
    const shown: Body = (_selected, onPick) => (
      <FileHtml
        path={handed.path}
        pointing={pointing()}
        translated={handed.translated()}
        language={handed.language()}
        model={handed.model()}
        htmlAddress={handed.htmlAddress}
        hearChanges={handed.hearChanges}
        onCopy={handed.onCopy}
        translations={translations()}
        onTranslateAnew={() => setTexts([])}
        onTexts={(drawn) => setTexts((before) => withNew(before, drawn))}
        onPick={(marks, source) =>
          openFormOnPart(say, onPick, partOf(handed.lines(), source, marks))
        }
        onSelect={(selected) =>
          openFormOnPart(
            say,
            onPick,
            spanOf(handed.lines(), selected.shown, selected.first, selected.last),
            selected.text,
          )
        }
        onStop={() => setPointing(false)}
      />
    );
    return {
      ...parts,
      look: () => (handed.rendered() ? "filled" : "written"),
      header: () => (
        <Show when={handed.rendered()}>
          <Toggle pressed={pointing()} onPressed={setPointing}>
            {say("point")}
          </Toggle>
        </Show>
      ),
      body: () => (handed.rendered() ? shown : undefined),
      elements: () => (handed.rendered() ? [] : undefined),
    };
  },
  diff: translatesDiff,
};
