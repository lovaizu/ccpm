// How the page copies the text of a mouse selection as the user selects it, as a terminal copies on
// selection, since the comment form that opens on the selection takes the focus, and with it the
// keys that copy; and where the short notice of a copy shows.
import { createSignal } from "solid-js";

/** A point of the page's viewport, in CSS pixels from its top left. */
export type Point = { x: number; y: number };

// Long enough to read one word, short enough to be gone before the user reads the form.
const NOTICE_MS = 1000;

const [notice, setNotice] = createSignal<Point | undefined>(undefined);

/** Gives where the notice of the last copy shows, tracked, or undefined while none shows. */
export function copiedAt(): Point | undefined {
  return notice();
}

/**
 * Writes `text` to the clipboard, and once the browser wrote it, shows the notice at `at` for a
 * second, in place of any notice before. Where the browser refuses, as without the user's
 * activation, or has no clipboard, as on a page outside a secure context, it shows nothing and
 * throws nothing. The promise settles once the write did or failed.
 */
export async function copySelected(text: string, at: Point): Promise<void> {
  // The browser's types give every page a clipboard, but one outside a secure context has none.
  const clipboard = navigator.clipboard as Clipboard | undefined;
  if (clipboard === undefined) return;
  try {
    await clipboard.writeText(text);
  } catch {
    return;
  }
  const shown = { ...at };
  setNotice(shown);
  setTimeout(() => setNotice((now) => (now === shown ? undefined : now)), NOTICE_MS);
}
