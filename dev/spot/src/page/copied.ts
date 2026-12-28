import { type Accessor, createSignal } from "solid-js";
import type { Point } from "../elements/notices/CopiedNotice";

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
