import { toast } from "@ui-sdk/solid/toast";
import { type Accessor, createMemo, createSignal, onSettled, Show } from "solid-js";
import Button from "../../../elements/Button";
import { ArrowDown } from "../../../elements/Icons";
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
import FileHtml, { type Changed, type Sought } from "./FileHtml";
import { changesStyles, type HtmlChanges, htmlChanges, placeOfMark } from "./htmlChanges";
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
  sought?: Accessor<Sought | undefined>;
  onShowing?: (marks: string[] | undefined) => void;
};

function ChangesBar(props: {
  changes: HtmlChanges;
  stylesChanged: boolean;
  source: string;
  sought: Sought | undefined;
  showing: readonly string[] | undefined;
  translation: FileTranslation | undefined;
  onSought: (sought: Sought) => void;
  onSource: () => void;
}) {
  const say = useWordsOf(words);
  const marks = () => props.changes.marks;
  const count = () => marks().length + props.changes.unshown;
  const at = () => marks().indexOf(props.sought?.mark ?? "");
  const goToNext = () => {
    const mark = marks()[(at() + 1) % marks().length];
    if (mark !== undefined) props.onSought({ mark });
  };
  const hiddenAt = () => {
    const mark = marks()[at()];
    if (mark === undefined || props.showing?.includes(mark) !== false) return "";
    const place = placeOfMark(props.source, mark);
    if ("line" in place) return say("hiddenAtLine", place.line);
    return say("hiddenNear", props.translation?.of(place.heading) ?? place.heading);
  };
  return (
    <div
      role="group"
      aria-label={say("changesGroup")}
      class="flex shrink-0 flex-wrap items-center gap-x-2 gap-y-1 border-b border-rule px-4 py-1"
    >
      <Show when={marks().length > 0}>
        <Button small onClick={goToNext}>
          <span class="flex items-center gap-1 whitespace-nowrap">
            {at() < 0 ? say("changes", count()) : say("changeAt", at() + 1, marks().length)}
            <ArrowDown />
          </span>
        </Button>
      </Show>
      <Show when={props.changes.unshown > 0}>
        <Button small onClick={() => props.onSource()}>
          <span class="whitespace-nowrap">
            {marks().length > 0
              ? say("onlyInSource", props.changes.unshown)
              : say("allOnlyInSource", props.changes.unshown)}
          </span>
        </Button>
      </Show>
      <Show when={count() === 0}>
        <span class="whitespace-nowrap text-small text-ink-muted">{say("changes", 0)}</span>
      </Show>
      <Show when={props.stylesChanged}>
        <span class="min-w-0 text-small text-ink-muted">{say("stylesChanged")}</span>
      </Show>
      <span role="status" class="min-w-0 text-small text-ink-muted">
        {hiddenAt()}
      </span>
    </div>
  );
}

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
  const bodyOf = ({ lines, translation, changed, sought, onShowing }: Source): Body => {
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
        sought={sought?.()}
        onShowing={(marks) => onShowing?.(marks)}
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
    const changes = createMemo(() => (isShown() ? htmlChanges(handed.diff().sides) : undefined));
    const stylesChanged = createMemo(() => isShown() && changesStyles(handed.diff().sides));
    const changed = createMemo((): Changed | undefined => {
      const source = newSource();
      const marks = changes()?.marks;
      return source === undefined || marks === undefined ? undefined : { marks, source };
    });
    const [sought, setSought] = createSignal<Sought | undefined>(() => {
      newSource();
      return undefined;
    });
    const [showing, setShowing] = createSignal<readonly string[] | undefined>(undefined);
    const ofNewFile = framed.bodyOf({
      lines: () => newLines() ?? [],
      translation,
      changed,
      sought,
      onShowing: setShowing,
    });
    const shown: Body = (selected, onPick) => (
      <>
        <Show when={handed.diff().sides !== null && changed()}>
          {(now) => (
            <Show when={changes()}>
              {(each) => (
                <ChangesBar
                  changes={each()}
                  stylesChanged={stylesChanged()}
                  source={now().source}
                  sought={sought()}
                  showing={showing()}
                  translation={translation()}
                  onSought={setSought}
                  onSource={() => handed.onRendered(false)}
                />
              )}
            </Show>
          )}
        </Show>
        {ofNewFile(selected, (range) => onPick({ ...range, side: "new" }))}
      </>
    );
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
