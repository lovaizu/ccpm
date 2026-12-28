import { type Accessor, createMemo, createRoot, runWithOwner } from "solid-js";

export function createLasting<T>(load: () => Promise<T>): Accessor<T | undefined> {
  return runWithOwner(null, () => createRoot(() => createMemo(load, { loadingValue: undefined })));
}
