import { type Accessor, createEffect, createSignal, onSettled, Show, untrack } from "solid-js";
import type { Language } from "../../../../../../plugins/spot/contract/languages";
import type { TranslationModel } from "../../../../../../plugins/spot/contract/models";
import type { Point } from "../../../elements/CopiedNotice";
import {
  type DrawnText,
  type Heard,
  heardOf,
  pointMessage,
  reloadMessage,
  restoreMessage,
  translateMessage,
  translationsMessage,
  type Translated,
} from "../../../../../../plugins/spot/contract/picker";
import { htmlPartsOf } from "../../../../../../plugins/spot/contract/reads";

function pathAt(address: string, frameAddress: string): string | undefined {
  const used = htmlPartsOf(address);
  return used.key === htmlPartsOf(new URL(frameAddress).pathname).key ? used.path : undefined;
}

export default function FileHtml(props: {
  path: string;
  pointing: boolean;
  translated: boolean;
  translations: readonly Translated[];
  language: Language;
  model: TranslationModel;
  htmlAddress: (path: Accessor<string>) => Accessor<string>;
  hearChanges: (take: (path: string | undefined) => void) => () => void;
  onCopy: (text: string, at: Point) => void;
  onTranslateAnew: () => void;
  onTexts: (texts: DrawnText[]) => void;
  onPick: (nearestFirstMarks: string[], shownSource: string) => void;
  onSelect: (selected: Extract<Heard, { kind: "selected" }>) => void;
  onStop: () => void;
}) {
  const useAddress = untrack(() => props.htmlAddress);
  const address = useAddress(() => props.path);
  let frame: HTMLIFrameElement | undefined;
  const send = (message: unknown) => frame?.contentWindow?.postMessage(message, "*");
  const tellPointing = (on: boolean) => send(pointMessage(on));
  createEffect(() => props.pointing, tellPointing);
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
  let asked = false;
  let scrollsBack: unknown;
  const reloadOn = (changed: string | undefined) => {
    if (changed !== undefined && changed !== props.path && !used.has(changed)) return;
    asked = true;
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
    const heard = heardOf(event.data);
    if (heard?.kind === "picked") props.onPick(heard.marks, heard.shown);
    if (heard?.kind === "selected") {
      const box = frame.getBoundingClientRect();
      props.onCopy(heard.text, { x: box.left + heard.x, y: box.top + heard.y });
      props.onSelect(heard);
    }
    if (heard?.kind === "picked" || heard?.kind === "stopped") props.onStop();
    if (heard?.kind === "used") addUsed(heard.addresses, frame.src);
    if (heard?.kind === "texts" && props.translated) props.onTexts(heard.texts);
    if (heard?.kind === "place" && asked) {
      asked = false;
      scrollsBack = heard.scrolls;
      showAgain({ hash: heard.hash });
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
            tellPointing(props.pointing);
            startTranslating(props.translated);
            if (scrollsBack !== undefined) send(restoreMessage(scrollsBack));
            scrollsBack = undefined;
          }}
        />
      )}
    </Show>
  );
}
