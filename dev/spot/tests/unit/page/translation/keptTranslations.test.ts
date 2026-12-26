import { fillRoom } from "../browser";
import { afterEach, expect, test } from "bun:test";
import {
  keepNames,
  keepTranslation,
  keptNames,
  keptTranslation,
} from "../../../../src/translation/keptTranslations";

afterEach(() => localStorage.clear());

const BY = { path: "README.md", form: "markdown", language: "ja", model: "sonnet" } as const;
const NAMES = [
  { written: "note", name: "メモ" },
  { written: "pick", name: "指定箇所" },
];
const fileOf = (...texts: string[]) => ({
  path: BY.path,
  form: BY.form,
  blocks: texts.map((text, id) => ({ id, text })),
});

test("Given a translation kept, when it's read by its own file, language, model, form, and text, then it reads, and by any other of them it doesn't", () => {
  keepTranslation(BY, "A note.", "メモです。");
  expect([
    keptTranslation(BY, "A note."),
    keptTranslation({ ...BY, path: "docs/README.md" }, "A note."),
    keptTranslation({ ...BY, language: "en" }, "A note."),
    keptTranslation({ ...BY, model: "haiku" }, "A note."),
    keptTranslation({ ...BY, form: "source" }, "A note."),
    keptTranslation(BY, "A note"),
  ]).toEqual(["メモです。", undefined, undefined, undefined, undefined, undefined]);
});

test("Given what the browser kept from spot's earlier way of asking, when it's read, then none of it is used", () => {
  const { model, language, form, path } = BY;
  const keep = (key: unknown[], value: string) =>
    localStorage.setItem(`spot.translation:${JSON.stringify(key)}`, value);
  keep(["block", 3, model, language, form, path, "A note."], "ノート。");
  keep(["names", 2, model, language, form, path], JSON.stringify(NAMES));
  expect([keptTranslation(BY, "A note."), keptNames(BY, [fileOf("A note.")])]).toEqual([
    undefined,
    undefined,
  ]);
});

test("Given names kept, when the file still tells of half of them, then they read, whichever model asks, and in the other language there are none", () => {
  keepNames(BY, NAMES);
  const file = fileOf("Notes", "It keeps each note.");
  expect([keptNames(BY, [file]), keptNames({ ...BY, language: "en" }, [file])]).toEqual([
    NAMES,
    undefined,
  ]);
});

test("Given no names kept, when a file's are read, then it has none", () => {
  expect(keptNames(BY, [fileOf("It keeps each note.")])).toBeUndefined();
});

test("Given names kept of another repository's file at the same path, when this file tells of fewer than half of them, then it has none", () => {
  keepNames(BY, NAMES);
  expect(keptNames(BY, [fileOf("It plays music.")])).toBeUndefined();
});

test("Given the browser's room for the page full, when a translation is kept, then those kept before go, the earlier way's among them, the new one stays, and so does what another page keeps", () => {
  localStorage.setItem("another page", "its own");
  localStorage.setItem("spot.translation:ja\nmarkdown\nA note.", "ノート。");
  keepTranslation(BY, "A note.", "メモです。");
  const giveRoom = fillRoom();
  keepTranslation(BY, "A pick.", "指定箇所です。");
  giveRoom();
  expect([
    keptTranslation(BY, "A note."),
    keptTranslation(BY, "A pick."),
    localStorage.length,
    localStorage.getItem("another page"),
  ]).toEqual([undefined, "指定箇所です。", 2, "its own"]);
});
