import { expect, test } from "bun:test";
import { heardOf, pointMessage } from "../../../../../src/features/file/htmlPicker";

test("Given Point turned on, when the page tells the picker, then the message says point, on", () => {
  expect(pointMessage(true)).toEqual({ spot: "point", on: true });
});

test("Given Point turned off, when the page tells the picker, then the message says point, off", () => {
  expect(pointMessage(false)).toEqual({ spot: "point", on: false });
});

test("Given a part picked, when the page hears the picker, then it hears the marks, nearest first, and the source the frame shows", () => {
  expect(heardOf({ spot: "picked", marks: ["2:3", "1:1"], shown: "<h1>Deck</h1>" })).toEqual({
    kind: "picked",
    marks: ["2:3", "1:1"],
    shown: "<h1>Deck</h1>",
  });
});

test("Given a pick that names no marks, when the page hears it, then it hears a pick of no marks", () => {
  expect(heardOf({ spot: "picked", marks: [], shown: "" })).toEqual({
    kind: "picked",
    marks: [],
    shown: "",
  });
});

test("Given a pick whose marks aren't a list, when the page hears it, then it hears nothing", () => {
  expect(heardOf({ spot: "picked", marks: "2:3", shown: "" })).toBeUndefined();
});

test("Given a pick whose marks hold other than text, when the page hears it, then it hears nothing", () => {
  expect(heardOf({ spot: "picked", marks: ["2:3", 1], shown: "" })).toBeUndefined();
});

test("Given a pick with no source the frame shows, when the page hears it, then it hears nothing", () => {
  expect(heardOf({ spot: "picked", marks: ["2:3"] })).toBeUndefined();
});

test("Given a pick whose source the frame shows isn't text, when the page hears it, then it hears nothing", () => {
  expect(heardOf({ spot: "picked", marks: ["2:3"], shown: 1 })).toBeUndefined();
});

test("Given Esc pressed in the frame, when the page hears the picker, then it hears that Point stopped", () => {
  expect(heardOf({ spot: "point", on: false })).toEqual({ kind: "stopped" });
});

test("Given a message that turns Point on, when the page hears it from the frame, then it hears nothing", () => {
  expect(heardOf({ spot: "point", on: true })).toBeUndefined();
});

test("Given a message of the file's own script, when the page hears it, then it hears nothing", () => {
  expect(heardOf({ slide: 3 })).toBeUndefined();
});

test("Given a message that isn't an object, when the page hears it, then it hears nothing", () => {
  expect(heardOf("picked")).toBeUndefined();
});

test("Given a message of null, when the page hears it, then it hears nothing", () => {
  expect(heardOf(null)).toBeUndefined();
});
