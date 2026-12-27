import "../browser";
import { afterEach, beforeEach, expect, jest, spyOn, test } from "bun:test";
import { flush } from "solid-js";
import { createRoot } from "solid-js";
import { type Copied, makeCopied } from "../../../../src/page/copied";

let copied: Copied;
const copiedAt = () => copied.at();
const copySelected = (text: string, at: { x: number; y: number }) => copied.copy(text, at);

beforeEach(() => {
  copied = createRoot(makeCopied);
  jest.useFakeTimers();
});

afterEach(() => {
  jest.advanceTimersByTime(1000);
  jest.useRealTimers();
  jest.restoreAllMocks();
  flush();
});

test("Given a clipboard that writes, when the text of a selection is copied at a point, then the clipboard holds the text and the notice shows at that point", async () => {
  await copySelected("beta gamma", { x: 120, y: 48 });
  flush();
  expect([await navigator.clipboard.readText(), copiedAt()]).toEqual([
    "beta gamma",
    { x: 120, y: 48 },
  ]);
});

test("Given a copy's notice shown, when 1 second passes, then the notice goes", async () => {
  await copySelected("beta", { x: 10, y: 20 });
  jest.advanceTimersByTime(1000);
  flush();
  expect(copiedAt()).toBeUndefined();
});

test("Given a copy's notice shown, when less than 1 second passes, then the notice stays", async () => {
  await copySelected("beta", { x: 10, y: 20 });
  jest.advanceTimersByTime(999);
  flush();
  expect(copiedAt()).toEqual({ x: 10, y: 20 });
});

test("Given a copy's notice shown for half a second, when another selection is copied and 1 second passes from the first, then the notice stays at the other's point", async () => {
  await copySelected("beta", { x: 10, y: 20 });
  jest.advanceTimersByTime(500);
  await copySelected("delta", { x: 30, y: 40 });
  jest.advanceTimersByTime(500);
  flush();
  expect(copiedAt()).toEqual({ x: 30, y: 40 });
});

test("Given a clipboard that refuses, as without the user's activation, when the text of a selection is copied, then no notice shows and nothing is thrown", async () => {
  spyOn(navigator.clipboard, "writeText").mockRejectedValue(
    new DOMException("", "NotAllowedError"),
  );
  await copySelected("beta", { x: 10, y: 20 });
  flush();
  expect(copiedAt()).toBeUndefined();
});

test("Given no clipboard, as on a page not in a secure context, when the text of a selection is copied, then no notice shows and nothing is thrown", async () => {
  Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
  try {
    await copySelected("beta", { x: 10, y: 20 });
  } finally {
    Reflect.deleteProperty(navigator, "clipboard");
  }
  flush();
  expect(copiedAt()).toBeUndefined();
});
