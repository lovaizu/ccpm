// How the page shows an HTML file of the repository as it looks: in a frame that fills the file's
// pane below its header, at the address that spot's server gives, where its own styles, scripts and
// images load and it works as in a browser, apart from the page, as spot's server/html.ts keeps it.
import { createMemo } from "solid-js";
import { htmlAddressOf } from "../../state/files";

/**
 * Shows the HTML file at `path`, from the repository's top, as a browser shows it, in a frame that
 * fills the rest of the height of the box it lies in, a box laid out as a column.
 */
export default function FileHtml(props: { path: string }) {
  const address = createMemo(() => htmlAddressOf(props.path));
  return (
    <iframe
      src={address()}
      title={props.path}
      // A slide framework shows its deck in full screen at a key, as in a browser.
      allow="fullscreen"
      class="block w-full flex-1 border-0"
      // A browser shows a page that sets no background on the canvas of its light scheme, unless
      // the page asks for a dark one, whatever scheme spot's page is in.
      style={{ "color-scheme": "normal", "background-color": "Canvas" }}
    />
  );
}
