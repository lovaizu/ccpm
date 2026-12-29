import { type Accessor, createEffect, createSignal, onSettled, Show, untrack } from "solid-js";
import type { Language } from "../../../../../../plugins/spot/contract/languages";
import type { TranslationModel } from "../../../../../../plugins/spot/contract/models";
import type { Point } from "../../../elements/notices/CopiedNotice";
import {
  type DrawnText,
  type FromPicker,
  fromPickerOf,
  marksMessage,
  pointMessage,
  reloadMessage,
  restoreMessage,
  revealMessage,
  translateMessage,
  translationsMessage,
  type Translated,
} from "../../../../../../plugins/spot/contract/picker";
import { htmlPartsOf } from "../../../../../../plugins/spot/contract/routes";

export type Changed = { marks: readonly string[]; source: string };

export type Sought = { mark: string };

function pathAt(address: string, frameAddress: string): string | undefined {
  const used = htmlPartsOf(address);
  return used.key === htmlPartsOf(new URL(frameAddress).pathname).key ? used.path : undefined;
}

export default function FileHtml(props: {
  path: string;
  pointing: boolean;
  translated: boolean;
  translations: readonly Translated[];
  changed: Changed | undefined;
  sought: Sought | undefined;
  language: Language;
  model: TranslationModel;
  htmlAddress: (path: Accessor<string>) => Accessor<string>;
  hearChanges: (take: (path: string | undefined) => void) => () => void;
  onCopy: (text: string, at: Point) => void;
  onTranslateAnew: () => void;
  onTexts: (texts: DrawnText[]) => void;
  onPick: (nearestFirstMarks: string[], shownSource: string) => void;
  onSelect: (selected: Extract<FromPicker, { kind: "selected" }>) => void;
  onStop: () => void;
  onShowing: (marks: string[] | undefined) => void;
}) {
  const useAddress = untrack(() => props.htmlAddress);
  const address = useAddress(() => props.path);
  let frame: HTMLIFrameElement | undefined;
  const send = (message: unknown) => frame?.contentWindow?.postMessage(message, "*");
  const tellPointing = (on: boolean) => send(pointMessage(on));
  createEffect(() => props.pointing, tellPointing);
  const tellChanged = (changed: Changed | undefined) => {
    if (changed !== undefined) send(marksMessage(changed.marks, changed.source));
  };
  createEffect(() => props.changed, tellChanged);
  createEffect(
    () => props.sought,
    (sought) => {
      if (sought !== undefined) send(revealMessage(sought.mark));
    },
  );
  const startTranslating = (on: boolean) => {
    props.onTranslateAnew();
    send(translateMessage(on));
  };
  createEffect(
    () => ({ on: props.translated, to: props.language, by: props.model }),
    ({ on }) => startTranslating(on),
  );
  createEffect(
    () => props.translations,
    (translations) => {
      if (translations.length > 0) send(translationsMessage(translations));
    },
  );
  const used = new Set<string>();
  const [showing, showAgain] = createSignal({ hash: "" });
  let isReloading = false;
  let scrollsToRestore: unknown;
  const reloadOn = (changed: string | undefined) => {
    if (changed !== undefined && changed !== props.path && !used.has(changed)) return;
    isReloading = true;
    send(reloadMessage());
  };
  const addUsed = (addresses: string[], frameAddress: string) => {
    for (const each of addresses) {
      const path = pathAt(each, frameAddress);
      if (path !== undefined) used.add(path);
    }
  };
  const hear = (event: MessageEvent) => {
    if (frame === undefined || event.source !== frame.contentWindow) return;
    const message = fromPickerOf(event.data);
    if (message?.kind === "picked") props.onPick(message.marks, message.shown);
    if (message?.kind === "selected") {
      const box = frame.getBoundingClientRect();
      props.onCopy(message.text, { x: box.left + message.x, y: box.top + message.y });
      props.onSelect(message);
    }
    if (message?.kind === "picked" || message?.kind === "stopped") props.onStop();
    if (message?.kind === "showing") props.onShowing(message.marks);
    if (message?.kind === "used") addUsed(message.addresses, frame.src);
    if (message?.kind === "texts" && props.translated) props.onTexts(message.texts);
    if (message?.kind === "place" && isReloading) {
      isReloading = false;
      scrollsToRestore = message.scrolls;
      showAgain({ hash: message.hash });
    }
  };
  onSettled(() => {
    window.addEventListener("message", hear);
    const stopHearing = props.hearChanges(reloadOn);
    return () => {
      window.removeEventListener("message", hear);
      stopHearing();
    };
  });
  return (
    <Show when={showing()} keyed>
      {(each) => (
        <iframe
          ref={(element) => {
            frame = element;
          }}
          src={`${address()}${each.hash}`}
          title={props.path}
          allow="fullscreen"
          class="block w-full flex-1 border-0"
          style={{ "color-scheme": "normal", "background-color": "Canvas" }}
          onLoad={() => {
            props.onShowing(undefined);
            tellPointing(props.pointing);
            tellChanged(props.changed);
            startTranslating(props.translated);
            if (scrollsToRestore !== undefined) send(restoreMessage(scrollsToRestore));
            scrollsToRestore = undefined;
          }}
        />
      )}
    </Show>
  );
}
