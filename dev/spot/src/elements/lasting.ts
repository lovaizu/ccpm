// The value lies apart from the part that first reads it, so that it stays for every other part
// once that part is gone.
import { type Accessor, createMemo, createRoot, runWithOwner } from "solid-js";

export function createLasting<T>(load: () => Promise<T>): Accessor<T | undefined> {
  return runWithOwner(null, () => createRoot(() => createMemo(load, { loadingValue: undefined })));
}
