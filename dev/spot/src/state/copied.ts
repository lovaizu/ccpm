// How the page copies the text of a mouse selection as the user selects it, as a terminal copies on
// selection, since the comment form that opens on the selection takes the focus, and with it the
// keys that copy; and where the short notice of a copy shows.
import { createSignal } from "solid-js";

export type Point = { x: number; y: number };

// Long enough to read one word, short enough to be gone before the user reads the form.
const NOTICE_MS = 1000;

const [notice, setNotice] = createSignal<Point | undefined>(undefined);

export function copiedAt(): Point | undefined {
  return notice();
}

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
