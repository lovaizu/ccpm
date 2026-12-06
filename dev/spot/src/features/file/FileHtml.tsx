// How the page shows an HTML file of the repository as it looks: in a frame that fills the file's
// pane below its header, at the address that spot's server gives, where its own styles, scripts and
// images load and it works as in a browser, apart from the page, as spot's server/html.ts keeps it;
// how the page talks with the picker in the frame, which picks a part while Point is on; and when and
// how the page shows the file again: at once as the file or a file that the frame loaded from the
// repository changes, in a new frame at the address's # that the picker told, where a slide
// framework keeps its slide, with each part scrolled back to where the user had it.
import { createEffect, createMemo, createSignal, onSettled, Show, untrack } from "solid-js";
import { changesOf, htmlAddressOf } from "../../state/files";
import { heardOf, pointMessage, reloadMessage, restoreMessage } from "./htmlPicker";

// The path, from the repository's top, of the file that the frame loaded at `address`, from the
// server's top, or undefined where it isn't one under `top`, the address of the HTML file's folder:
// the HTML path, then the folder's key, as spot's server/html.ts gives it, followed by the path,
// each part URL-encoded.
function pathAt(address: string, top: string): string | undefined {
  if (!address.startsWith(top)) return undefined;
  try {
    return decodeURIComponent(address.slice(top.length));
  } catch (error) {
    /* istanbul ignore if -- decodeURIComponent throws URIError alone */
    if (!(error instanceof URIError)) throw error;
    return undefined;
  }
}

/**
 * Shows the HTML file at `path`, from the repository's top, as a browser shows it, in a frame that
 * fills the rest of the height of the box it lies in, a box laid out as a column. While `pointing`
 * is true, a click in the frame picks a part, and calls `onPick` with the marks of the part and of
 * each element that holds it, nearest first, and the source of the file that the frame shows, as
 * htmlPicker.ts gives them; a pick, or Esc in the frame, calls `onStop`, as the picker turns Point
 * off. Once the server tells a change to the file, or to a file that the frame loaded from the
 * repository, a new frame shows the file, at the # that the address had and with each part
 * scrolled to where the user had it.
 */
export default function FileHtml(props: {
  path: string;
  pointing: boolean;
  onPick: (marks: string[], shown: string) => void;
  onStop: () => void;
}) {
  const address = createMemo(() => htmlAddressOf(props.path));
  let frame: HTMLIFrameElement | undefined;
  // The frame's file takes an origin of no site, so the page sends to any, and hears only its frame.
  const send = (message: unknown) => frame?.contentWindow?.postMessage(message, "*");
  const tell = (on: boolean) => send(pointMessage(on));
  createEffect(() => props.pointing, tell);
  // Each file that the frame shows or loaded from the repository, with how many changes to it the
  // server had told as the frame last loaded it.
  const [used, setUsed] = createSignal<ReadonlyMap<string, number>>(
    untrack(() => new Map([[props.path, changesOf(props.path)]])),
  );
  // The frame shown, by the # of its address; a new one for each time the file shows again.
  const [shown, setShown] = createSignal({ hash: "" });
  // Whether the page has asked the picker where the user is, and where they had scrolled the
  // file's parts, as the picker told it, until the new frame scrolls them back.
  let asked = false;
  let scrollsBack: unknown;
  createEffect(
    () => [...used()].some(([path, seen]) => changesOf(path) > seen),
    (changed) => {
      if (!changed) return;
      setUsed((was) => new Map([...was.keys()].map((path) => [path, changesOf(path)])));
      asked = true;
      send(reloadMessage());
    },
  );
  // Watches each file at `addresses` that the frame at `at`, the frame's address, loaded.
  const addUsed = (addresses: string[], at: string) => {
    // The address of the HTML file's folder: the HTML path and the folder's key, up to the path.
    const top = `${new URL(at).pathname.split("/").slice(0, 3).join("/")}/`;
    const added = addresses.flatMap((each) => pathAt(each, top) ?? []);
    setUsed((was) => {
      const next = new Map(was);
      for (const path of added) if (!next.has(path)) next.set(path, changesOf(path));
      return next;
    });
  };
  const hear = (event: MessageEvent) => {
    if (frame === undefined || event.source !== frame.contentWindow) return;
    const heard = heardOf(event.data);
    if (heard?.kind === "picked") props.onPick(heard.marks, heard.shown);
    if (heard?.kind === "picked" || heard?.kind === "stopped") props.onStop();
    if (heard?.kind === "used") addUsed(heard.addresses, frame.src);
    // A place that the page didn't ask for, as a script of the file sent, shows nothing again.
    if (heard?.kind === "place" && asked) {
      asked = false;
      scrollsBack = heard.scrolls;
      setShown({ hash: heard.hash });
    }
  };
  onSettled(() => {
    window.addEventListener("message", hear);
    return () => window.removeEventListener("message", hear);
  });
  return (
    <Show when={shown()} keyed>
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
          // A file shown again starts with Point as the page has it, and its parts where the user
          // had them.
          onLoad={() => {
            tell(props.pointing);
            if (scrollsBack !== undefined) send(restoreMessage(scrollsBack));
            scrollsBack = undefined;
          }}
        />
      )}
    </Show>
  );
}
