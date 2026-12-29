import { expect, test } from "bun:test";
import {
  fromPickerOf,
  marksMessage,
  pointMessage,
  reloadMessage,
  restoreMessage,
  revealMessage,
  toPickerOf,
  translateMessage,
  translationsMessage,
} from "../../../../../plugins/spot/contract/picker";

test("Given Point turned on, when the page tells the picker, then the message says point, on", () => {
  expect(pointMessage(true)).toEqual({ spot: "point", on: true });
});

test("Given Point turned off, when the page tells the picker, then the message says point, off", () => {
  expect(pointMessage(false)).toEqual({ spot: "point", on: false });
});

test("Given a part picked, when the page hears the picker, then it hears the marks, nearest first, and the source the frame shows", () => {
  expect(fromPickerOf({ spot: "picked", marks: ["2:3", "1:1"], shown: "<h1>Deck</h1>" })).toEqual({
    kind: "picked",
    marks: ["2:3", "1:1"],
    shown: "<h1>Deck</h1>",
  });
});

test("Given a pick that names no marks, when the page hears it, then it hears a pick of no marks", () => {
  expect(fromPickerOf({ spot: "picked", marks: [], shown: "" })).toEqual({
    kind: "picked",
    marks: [],
    shown: "",
  });
});

test("Given a pick whose marks aren't a list, when the page hears it, then it hears nothing", () => {
  expect(fromPickerOf({ spot: "picked", marks: "2:3", shown: "" })).toBeUndefined();
});

test("Given a pick whose marks hold other than text, when the page hears it, then it hears nothing", () => {
  expect(fromPickerOf({ spot: "picked", marks: ["2:3", 1], shown: "" })).toBeUndefined();
});

test("Given a pick with no source the frame shows, when the page hears it, then it hears nothing", () => {
  expect(fromPickerOf({ spot: "picked", marks: ["2:3"] })).toBeUndefined();
});

test("Given a pick whose source the frame shows isn't text, when the page hears it, then it hears nothing", () => {
  expect(fromPickerOf({ spot: "picked", marks: ["2:3"], shown: 1 })).toBeUndefined();
});

test("Given Esc pressed in the frame, when the page hears the picker, then it hears that Point stopped", () => {
  expect(fromPickerOf({ spot: "point", on: false })).toEqual({ kind: "stopped" });
});

test("Given a message that turns Point on, when the page hears it from the frame, then it hears nothing", () => {
  expect(fromPickerOf({ spot: "point", on: true })).toBeUndefined();
});

test("Given a message of the file's own script, when the page hears it, then it hears nothing", () => {
  expect(fromPickerOf({ slide: 3 })).toBeUndefined();
});

test("Given a message that isn't an object, when the page hears it, then it hears nothing", () => {
  expect(fromPickerOf("picked")).toBeUndefined();
});

test("Given a message of null, when the page hears it, then it hears nothing", () => {
  expect(fromPickerOf(null)).toBeUndefined();
});

test("Given a change to the file, when the page tells the picker that it shows the file again, then the message says reload", () => {
  expect(reloadMessage()).toEqual({ spot: "reload" });
});

test("Given the scrolls that the picker told, when the page sends them back, then the message says restore with them as they were", () => {
  const scrolls = [{ at: [1], left: 0, top: 40 }];
  expect(restoreMessage(scrolls)).toEqual({ spot: "restore", scrolls });
});

test("Given the frame loaded files, when the page hears the picker, then it hears their addresses", () => {
  expect(fromPickerOf({ spot: "used", addresses: ["/html/key/deck.css"] })).toEqual({
    kind: "used",
    addresses: ["/html/key/deck.css"],
  });
});

test("Given files used whose addresses hold other than text, when the page hears it, then it hears nothing", () => {
  expect(fromPickerOf({ spot: "used", addresses: ["/html/key/deck.css", 1] })).toBeUndefined();
});

test("Given the place of the file shown, when the page hears the picker, then it hears the # and the scrolls as they were", () => {
  const scrolls = [{ at: [], left: 0, top: 120 }];
  expect(fromPickerOf({ spot: "place", hash: "#/3", scrolls })).toEqual({
    kind: "place",
    hash: "#/3",
    scrolls,
  });
});

test("Given a place with no # in the address, when the page hears it, then it hears an empty #", () => {
  expect(fromPickerOf({ spot: "place", hash: "", scrolls: [] })).toEqual({
    kind: "place",
    hash: "",
    scrolls: [],
  });
});

test("Given a place whose # doesn't start with #, when the page hears it, then it hears nothing, as it would name another file", () => {
  expect(fromPickerOf({ spot: "place", hash: "/../other.html", scrolls: [] })).toBeUndefined();
});

test("Given a place whose # isn't text, when the page hears it, then it hears nothing", () => {
  expect(fromPickerOf({ spot: "place", hash: 3, scrolls: [] })).toBeUndefined();
});

test("Given a selection of text ended in the frame, when the page hears the picker, then it hears the marks around its first and last text, the text, the source the frame shows, and the point in the frame where the click ended it", () => {
  expect(
    fromPickerOf({
      spot: "selected",
      first: ["2:3", "1:1"],
      last: ["3:3", "1:1"],
      text: "eck\n  One",
      shown: "<h1>Deck</h1>",
      x: 140.5,
      y: 32,
    }),
  ).toEqual({
    kind: "selected",
    first: ["2:3", "1:1"],
    last: ["3:3", "1:1"],
    text: "eck\n  One",
    shown: "<h1>Deck</h1>",
    x: 140.5,
    y: 32,
  });
});

test("Given a selection whose point across isn't a number, when the page hears it, then it hears nothing", () => {
  expect(
    fromPickerOf({ spot: "selected", first: [], last: [], text: "Deck", shown: "", x: "1", y: 2 }),
  ).toBeUndefined();
});

test("Given a selection whose point down isn't a finite number, when the page hears it, then it hears nothing", () => {
  expect(
    fromPickerOf({ spot: "selected", first: [], last: [], text: "Deck", shown: "", x: 1, y: NaN }),
  ).toBeUndefined();
});

test("Given a selection whose first marks aren't a list of text, when the page hears it, then it hears nothing", () => {
  expect(
    fromPickerOf({
      spot: "selected",
      first: "2:3",
      last: ["2:3"],
      text: "Deck",
      shown: "",
      x: 1,
      y: 2,
    }),
  ).toBeUndefined();
});

test("Given a selection whose last marks aren't a list of text, when the page hears it, then it hears nothing", () => {
  expect(
    fromPickerOf({
      spot: "selected",
      first: ["2:3"],
      last: [1],
      text: "Deck",
      shown: "",
      x: 1,
      y: 2,
    }),
  ).toBeUndefined();
});

test("Given a selection whose text is a number, when the page hears it, then it hears nothing", () => {
  expect(
    fromPickerOf({
      spot: "selected",
      first: ["2:3"],
      last: ["2:3"],
      text: 1,
      shown: "",
      x: 1,
      y: 2,
    }),
  ).toBeUndefined();
});

test("Given a selection with no source the frame shows, when the page hears it, then it hears nothing", () => {
  expect(
    fromPickerOf({ spot: "selected", first: ["2:3"], last: ["2:3"], text: "Deck", x: 1, y: 2 }),
  ).toBeUndefined();
});

const TEXTS = [{ text: "資料です", headingLevel: 1 }, { text: '<a href="#next">次へ</a>' }];

test("Given the texts that the frame draws, when the page hears the picker, then it hears each text, a heading with its level", () => {
  expect<unknown>(fromPickerOf({ spot: "texts", texts: TEXTS })).toEqual({
    kind: "texts",
    texts: TEXTS,
  });
});

test.each([
  ["a text that isn't one", { text: 1 }],
  ["a heading of a level that HTML has none of", { text: "資料です", headingLevel: 7 }],
])("Given texts with %s, when the page hears them, then it hears nothing", (_, wrong) => {
  expect(fromPickerOf({ spot: "texts", texts: [...TEXTS, wrong] })).toBeUndefined();
});

test.each([
  ["on", true],
  ["off", false],
])(
  "Given Translate turned %s, when the page tells the picker, then the message says translate, and whether it's on",
  (_, on) => {
    expect(translateMessage(on)).toEqual({ spot: "translate", on });
  },
);

test("Given translations that came, when the page hands them to the picker, then the message holds each with the text it takes the place of", () => {
  const translations = [{ text: "資料です", translation: "Slides" }];
  expect(translationsMessage(translations)).toEqual({ spot: "translations", translations });
});

test("Given each message of the page's makers, when the picker reads it, then it hears the message as made", () => {
  const messages = [
    pointMessage(true),
    reloadMessage(),
    restoreMessage([{ at: [0, 1], left: 0, top: 40 }]),
    translateMessage(false),
    translationsMessage([{ text: "A", translation: "B" }]),
    marksMessage(["2:3"], "<h1>Deck</h1>"),
    revealMessage("2:3"),
  ];
  expect<unknown[]>(messages.map(toPickerOf)).toEqual(messages);
});

test("Given a message of the file's own script, when the picker reads it, then it hears nothing", () => {
  expect(toPickerOf({ spot: "slide", at: 1 })).toBeUndefined();
});

test("Given elements to mark, when the page tells the picker, then the message holds their marks and the source that they were counted in", () => {
  expect(marksMessage(["2:3", "3:3"], "<h1>Deck</h1>")).toEqual({
    spot: "marks",
    marks: ["2:3", "3:3"],
    source: "<h1>Deck</h1>",
  });
});

test("Given a change to go to, when the page tells the picker, then the message says reveal, with its mark", () => {
  expect(revealMessage("2:3")).toEqual({ spot: "reveal", mark: "2:3" });
});

test("Given the marks that show in the frame, when the page hears the picker, then it hears them", () => {
  expect(fromPickerOf({ spot: "showing", marks: ["2:3"] })).toEqual({
    kind: "showing",
    marks: ["2:3"],
  });
});

test("Given marks that show which hold other than text, when the page hears it, then it hears nothing", () => {
  expect(fromPickerOf({ spot: "showing", marks: [1] })).toBeUndefined();
});

test.each([
  ["marks that hold other than text", { spot: "marks", marks: [1], source: "" }],
  ["no source that they were counted in", { spot: "marks", marks: ["2:3"] }],
  ["a mark to go to that isn't text", { spot: "reveal", mark: 1 }],
])("Given a message with %s, when the picker reads it, then it hears nothing", (_, wrong) => {
  expect(toPickerOf(wrong)).toBeUndefined();
});
