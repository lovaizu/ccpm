// How the page shows an HTML file of the repository as it looks: in a frame that fills the file's
// pane below its header, at the address that spot's server gives, where its own styles, scripts and
// images load and it works as in a browser, apart from the page, as spot's server/html.ts keeps it;
// and how the page talks with the picker in the frame, which picks a part while Point is on.
import { createEffect, createMemo, onSettled } from "solid-js";
import { htmlAddressOf } from "../../state/files";
import { heardOf, pointMessage } from "./htmlPicker";

/**
 * Shows the HTML file at `path`, from the repository's top, as a browser shows it, in a frame that
 * fills the rest of the height of the box it lies in, a box laid out as a column. While `pointing`
 * is true, a click in the frame picks a part, and calls `onPick` with the marks of the part and of
 * each element that holds it, nearest first, and the source of the file that the frame shows, as
 * htmlPicker.ts gives them; a pick, or Esc in the frame, calls `onStop`, as the picker turns Point
 * off.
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
  const tell = (on: boolean) => frame?.contentWindow?.postMessage(pointMessage(on), "*");
  createEffect(() => props.pointing, tell);
  const hear = (event: MessageEvent) => {
    if (frame === undefined || event.source !== frame.contentWindow) return;
    const heard = heardOf(event.data);
    if (heard?.kind === "picked") props.onPick(heard.marks, heard.shown);
    if (heard !== undefined) props.onStop();
  };
  onSettled(() => {
    window.addEventListener("message", hear);
    return () => window.removeEventListener("message", hear);
  });
  return (
    <iframe
      ref={(element) => {
        frame = element;
      }}
      src={address()}
      title={props.path}
      // A slide framework shows its deck in full screen at a key, as in a browser.
      allow="fullscreen"
      class="block w-full flex-1 border-0"
      // A browser shows a page that sets no background on the canvas of its light scheme, unless
      // the page asks for a dark one, whatever scheme spot's page is in.
      style={{ "color-scheme": "normal", "background-color": "Canvas" }}
      // A file shown again starts with Point as the page has it.
      onLoad={() => tell(props.pointing)}
    />
  );
}
