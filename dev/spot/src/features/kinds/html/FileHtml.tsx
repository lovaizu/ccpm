// How the page shows an HTML file of the repository as a browser does, apart from the page, as
// spot's server/html.ts keeps it, and shows it again where the user was as it or a file it loads
// changes.
import { createEffect, createMemo, createSignal, onSettled, Show } from "solid-js";
import { language } from "../../../i18n/language";
import { copySelected } from "../../../state/copied";
import { hearChanges, htmlAddressOf } from "../../../state/files";
import { translatorOf } from "../../../state/translations";
import {
  type Heard,
  heardOf,
  pointMessage,
  reloadMessage,
  restoreMessage,
  translateMessage,
  translationsMessage,
  type Translated,
} from "./htmlPicker";

// The form of an address is also in spot's server/html.ts, as addressOf(): the HTML path, the key
// of the HTML file's folder, then the path from the repository's top, each part URL-encoded.
function pathAt(address: string, frameAddress: string): string | undefined {
  const top = `${new URL(frameAddress).pathname.split("/").slice(0, 3).join("/")}/`;
  if (!address.startsWith(top)) return undefined;
  try {
    return decodeURIComponent(address.slice(top.length));
  } catch (error) {
    /* istanbul ignore if -- decodeURIComponent throws URIError alone */
    if (!(error instanceof URIError)) throw error;
    return undefined;
  }
}

// Without its tags, whose names and attributes would count as English. The document that the parser
// makes loads and runs nothing.
function wordsIn(html: string): string {
  return new DOMParser().parseFromString(html, "text/html").body.textContent;
}

function translatedOf(texts: string[]): Translated[] {
  const translate = translatorOf(texts.map(wordsIn));
  if (translate === undefined) return [];
  return texts.flatMap((text) => {
    const translation = translate(text);
    return translation === undefined ? [] : [{ text, translation }];
  });
}

export default function FileHtml(props: {
  path: string;
  pointing: boolean;
  translated: boolean;
  /** `marks` come nearest first, and `shown` is the source of the file that the frame shows. */
  onPick: (marks: string[], shown: string) => void;
  onSelect: (selected: Extract<Heard, { kind: "selected" }>) => void;
  onStop: () => void;
}) {
  const address = createMemo(() => htmlAddressOf(props.path));
  let frame: HTMLIFrameElement | undefined;
  // The frame's file takes an origin of no site, so the page sends to any, and hears only its frame.
  const send = (message: unknown) => frame?.contentWindow?.postMessage(message, "*");
  const tellPointing = (on: boolean) => send(pointMessage(on));
  createEffect(() => props.pointing, tellPointing);
  // What the frame has handed since it last started to translate.
  const [texts, setTexts] = createSignal<string[]>([]);
  const startTranslating = (on: boolean) => {
    setTexts([]);
    send(translateMessage(on));
  };
  createEffect(
    () => ({ on: props.translated, to: language() }),
    ({ on }) => startTranslating(on),
  );
  createEffect(
    () => (props.translated ? translatedOf(texts()) : []),
    (translations) => {
      if (translations.length > 0) send(translationsMessage(translations));
    },
  );
  const used = new Set<string>();
  // The frame to show, by the # of its address; a new one for each time the file shows again.
  const [showing, showAgain] = createSignal({ hash: "" });
  let asked = false;
  let scrollsBack: unknown;
  const reloadOn = (changed: string) => {
    if (changed !== props.path && !used.has(changed)) return;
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
      void copySelected(heard.text, { x: box.left + heard.x, y: box.top + heard.y });
      props.onSelect(heard);
    }
    if (heard?.kind === "picked" || heard?.kind === "stopped") props.onStop();
    if (heard?.kind === "used") addUsed(heard.addresses, frame.src);
    // The file's own script may send a text too, which costs nothing until the user asks.
    if (heard?.kind === "texts" && props.translated) {
      setTexts((before) => [...new Set([...before, ...heard.texts])]);
    }
    // A place that the page didn't ask for, as a script of the file sent, shows nothing again.
    if (heard?.kind === "place" && asked) {
      asked = false;
      scrollsBack = heard.scrolls;
      showAgain({ hash: heard.hash });
    }
  };
  onSettled(() => {
    window.addEventListener("message", hear);
    const stopHearing = hearChanges(reloadOn);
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
          // A slide framework shows its deck in full screen at a key, as in a browser.
          allow="fullscreen"
          class="block w-full flex-1 border-0"
          // A browser shows a page that sets no background on the canvas of its light scheme,
          // unless the page asks for a dark one, whatever scheme spot's page is in.
          style={{ "color-scheme": "normal", "background-color": "Canvas" }}
          // A file shown again starts with Point and Translate as the page has them, and its parts
          // where the user had them.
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
