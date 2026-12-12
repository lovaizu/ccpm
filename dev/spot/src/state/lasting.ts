// How the page holds a value that comes later and serves every part that reads it, such as a list
// fetched once: apart from the part that first reads it, so that the value stays once that part is
// gone.
import { type Accessor, createMemo, createRoot, runWithOwner } from "solid-js";

export function createLasting<T>(load: () => Promise<T>): Accessor<T | undefined> {
  return runWithOwner(null, () => createRoot(() => createMemo(load, { loadingValue: undefined })));
}
