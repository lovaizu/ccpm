// How a selection is copied, as the user selects it, since the comment form that opens on the
// selection takes the focus, and with it the keys that copy; and how long the notice of it shows.
import { type Accessor, createSignal } from "solid-js";
import type { Point } from "../elements/CopiedNotice";

// Long enough to read one word, short enough to be gone before the user reads the form.
const NOTICE_MS = 1000;

export type Copied = {
  at: Accessor<Point | undefined>;
  copy(text: string, at: Point): Promise<void>;
};

export function makeCopied(): Copied {
  const [notice, setNotice] = createSignal<Point | undefined>(undefined);
  return {
    at: notice,
    async copy(text, at) {
      // The browser's types give every page a clipboard, but one outside a secure context has none.
      const clipboard: Clipboard | undefined = navigator.clipboard;
      if (clipboard === undefined) return;
      try {
        await clipboard.writeText(text);
      } catch {
        return;
      }
      const shown = { ...at };
      setNotice(shown);
      setTimeout(() => setNotice((now) => (now === shown ? undefined : now)), NOTICE_MS);
    },
  };
}
