// What the page does for an HTML file otherwise than for every file: it shows the file as a browser
// does, where Point picks a part of it for a comment on the part's source lines, and translates its
// Source view and its diff by their lines.
import { toast } from "@ui-sdk/solid/toast";
import { createSignal, onSettled, Show } from "solid-js";
import Toggle from "../../../elements/Toggle";
import { wordsOf } from "../../../i18n/language";
import type { LineRange } from "../../../state/feedback";
import type { Body, Kind } from "../../sheet/kind";
import { shownTranslated, translatesDiff } from "../../sheet/translatedSource";
import FileHtml from "./FileHtml";
import { partOf, spanOf, type Part } from "./htmlLines";
import { words } from "./words";

// A browser opens a file of these extensions from the disk as HTML.
const HTML = /\.html?$/i;

const say = wordsOf(words);

function openFormOnPart(onPick: (range: LineRange) => void, part: Part, text?: string): void {
  if (part.kind === "lines") onPick({ ...part.range, ...(text !== undefined && { text }) });
  else if (part.kind === "changed") toast.info(say("pickedChanged"));
  else toast.info(say("pickedOutside"));
}

export const html: Kind = {
  takes: (path) => HTML.test(path),
  file: (handed) => {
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
    const shown: Body = (_selected, onPick) => (
      <FileHtml
        path={handed.path}
        pointing={pointing()}
        onPick={(marks, source) => openFormOnPart(onPick, partOf(handed.lines(), source, marks))}
        onSelect={(selected) =>
          openFormOnPart(
            onPick,
            spanOf(handed.lines(), selected.shown, selected.first, selected.last),
            selected.text,
          )
        }
        onStop={() => setPointing(false)}
      />
    );
    // TODO(rn@ccpm): task 006 gives the rendered file a Translate, which FileHtml.tsx hands the
    // picker.
    return {
      renders: () => true,
      translates: () => !handed.rendered(),
      look: () => (handed.rendered() ? "filled" : "written"),
      header: () => (
        <Show when={handed.rendered()}>
          <Toggle pressed={pointing()} onPressed={setPointing}>
            {say("point")}
          </Toggle>
        </Show>
      ),
      body: () => (handed.rendered() ? shown : undefined),
      shown: shownTranslated(handed.lines, () => handed.translated() && !handed.rendered()),
      // Its threads lie beside its header.
      elements: () => (handed.rendered() ? [] : undefined),
    };
  },
  diff: translatesDiff,
};
