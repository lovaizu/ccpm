// What the page does for an HTML file otherwise than for every file: it shows the file as a browser
// does, where Point picks a part of it for a comment on the part's source lines, and translates the
// text that it draws, and its Source view and its diff by their lines.
import { toast } from "@ui-sdk/solid/toast";
import { createSignal, onSettled, Show } from "solid-js";
import Toggle from "../../../elements/Toggle";
import { useWordsOf } from "../../../i18n/words";
import type { LineRange } from "../../../../../../plugins/spot/contract/thread";
import { htmlProse } from "../../sheet/fileProse";
import type { Body, Kind } from "../../sheet/kind";
import { createRenderedTranslation } from "../../sheet/renderedTranslation";
import { translatesDiff } from "../../sheet/translatedSource";
import FileHtml from "./FileHtml";
import { partOf, spanOf, type Part } from "./htmlLines";
import type { DrawnText, Translated } from "../../../../../../plugins/spot/contract/picker";
import { words } from "./words";

// A browser opens a file of these extensions from the disk as HTML.
const HTML = /\.html?$/i;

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
  takes: (path) => HTML.test(path),
  file: (handed) => {
    const say = useWordsOf(words);
    // Off again at each switch of the view, so that a file shown again starts with Point off.
    const [pointing, setPointing] = createSignal(() => {
      handed.rendered();
      return false;
    });
    // Esc turns Point off where focus lies on the page, as the picker in the frame does where it
    // lies there.
    const stopOnEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPointing(false);
    };
    onSettled(() => {
      document.addEventListener("keydown", stopOnEsc);
      return () => document.removeEventListener("keydown", stopOnEsc);
    });
    // What the frame has handed since it last started to translate.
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
      // Its threads lie beside its header.
      elements: () => (handed.rendered() ? [] : undefined),
    };
  },
  diff: translatesDiff,
};
