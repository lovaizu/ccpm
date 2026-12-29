import { toast } from "@ui-sdk/solid/toast";
import { type Accessor, createMemo, createSignal, onSettled, Show } from "solid-js";
import Toggle from "../../../elements/Toggle";
import { useWordsOf } from "../../../i18n/words";
import { splitLines } from "../../../../../../plugins/spot/contract/reads";
import type { LineRange } from "../../../../../../plugins/spot/contract/thread";
import { type FileProse, htmlProse } from "../../prose/fileProse";
import {
  type Body,
  type DiffPlaces,
  FILE_HEADER,
  type FramedFile,
  type Kind,
} from "../../sheet/kind";
import type { FileTranslation } from "../../sheet/open";
import { sidesOfDiff } from "../../sheet/patch";
import { createRenderedTranslation } from "../../prose/renderedTranslation";
import { translatesDiff } from "../../prose/translatedSource";
import FileHtml, { type Changed } from "./FileHtml";
import { htmlChanges } from "./htmlChanges";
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

const NOT_SEEN_IN_FRAME: DiffPlaces = {
  elementOn: () => FILE_HEADER,
  frameOf: () => undefined,
  framesIn: () => [],
  selectedOf: () => undefined,
};

type Source = {
  lines: Accessor<string[]>;
  translation: Accessor<FileTranslation | undefined>;
  changed?: Accessor<Changed | undefined>;
};

function createFramedHtml(handed: FramedFile, isShown: Accessor<boolean>) {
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
  const prose = (): FileProse => htmlProse(handed.path, texts());
  const header = () => (
    <Show when={isShown()}>
      <Toggle pressed={pointing()} onPressed={setPointing}>
        {say("point")}
      </Toggle>
    </Show>
  );
  const bodyOf = ({ lines, translation, changed }: Source): Body => {
    const translations = (): Translated[] =>
      texts().flatMap(({ text }) => {
        const translated = translation()?.of(text);
        return translated === undefined ? [] : [{ text, translation: translated }];
      });
    return (_selected, onPick) => (
      <FileHtml
        path={handed.path}
        pointing={pointing()}
        changed={changed?.()}
        translated={handed.translated()}
        language={handed.language()}
        model={handed.model()}
        htmlAddress={handed.htmlAddress}
        hearChanges={handed.hearChanges}
        onCopy={handed.onCopy}
        translations={translations()}
        onTranslateAnew={() => setTexts([])}
        onTexts={(drawn) => setTexts((before) => withNew(before, drawn))}
        onPick={(marks, source) => openFormOnPart(say, onPick, partOf(lines(), source, marks))}
        onSelect={(selected) =>
          openFormOnPart(
            say,
            onPick,
            spanOf(lines(), selected.shown, selected.first, selected.last),
            selected.text,
          )
        }
        onStop={() => setPointing(false)}
      />
    );
  };
  return { prose, header, bodyOf };
}

export const html: Kind = {
  takes: (path) => HTML_EXTENSION.test(path),
  file: (handed) => {
    const framed = createFramedHtml(handed, handed.rendered);
    const { translation, parts } = createRenderedTranslation(handed, framed.prose);
    const shown = framed.bodyOf({ lines: handed.lines, translation });
    return {
      ...parts,
      look: () => (handed.rendered() ? "filled" : "written"),
      header: framed.header,
      body: () => (handed.rendered() ? shown : undefined),
      elements: () => (handed.rendered() ? [] : undefined),
    };
  },
  diff: (handed) => {
    const newSource = createMemo(() =>
      handed.rendered() ? sidesOfDiff(handed.diff())?.new || undefined : undefined,
    );
    const newLines = createMemo(() => {
      const source = newSource();
      return source === undefined ? undefined : splitLines(source);
    });
    const isShown = () => newLines() !== undefined;
    const framed = createFramedHtml(handed, isShown);
    const translation = createMemo(() =>
      isShown() && handed.translated() ? handed.translate.file(framed.prose()) : undefined,
    );
    const source = translatesDiff({
      ...handed,
      translated: () => handed.translated() && !isShown(),
    });
    const changed = createMemo((): Changed | undefined => {
      const source = newSource();
      if (source === undefined) return undefined;
      return { marks: htmlChanges(handed.diff().sides).marks, source };
    });
    const ofNewFile = framed.bodyOf({ lines: () => newLines() ?? [], translation, changed });
    const shown: Body = (selected, onPick) =>
      ofNewFile(selected, (range) => onPick({ ...range, side: "new" }));
    return {
      renders: () => true,
      translates: source.translates,
      isTranslating: () => translation()?.isComing() === true || source.isTranslating(),
      look: () => (isShown() ? "filled" : "written"),
      header: framed.header,
      body: () => (isShown() ? shown : undefined),
      shown: source.shown,
      places: () => (isShown() ? NOT_SEEN_IN_FRAME : undefined),
    };
  },
};
