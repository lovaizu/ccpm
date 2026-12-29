import { expect, test } from "bun:test";
import { anchorOf, cardsOf, groupsOf, threadsIn } from "../../../../../src/features/feedback/cards";
import type { Thread } from "../../../../../../../plugins/spot/contract/thread";

const thread = (id: string, start?: number): Thread => ({
  id,
  path: "a.md",
  ...(start !== undefined && { lines: { start, end: start } }),
  exchanges: [],
});
const A = thread("a", 5);
const B = thread("b", 5);
const C = thread("c", 2);
const FILE = thread("f");
const elementOf = (each: Thread) => each.lines?.end ?? 0;
const topPxOf = (element: number) => element * 10;

test("Given no thread, when the lane's groups are made, then there are none", () => {
  expect(groupsOf([], elementOf, topPxOf, undefined)).toEqual([]);
});

test("Given threads on two elements and the file, when the lane's groups are made, then one group for each element down the file, each at its top, the open thread first", () => {
  expect(groupsOf([A, B, C, FILE], elementOf, topPxOf, "b")).toEqual([
    { key: "f", topPx: 0, element: 0, threads: [FILE] },
    { key: "c", topPx: 20, element: 2, threads: [C] },
    { key: "b", topPx: 50, element: 5, threads: [B, A] },
  ]);
});

const BUILD = thread("build", 6);
const REACT = thread("react", 10);
const LICENSE = thread("license", 12);
const drawnTopPxOf = (element: number) => ({ 6: 400, 10: 800, 12: 240 })[element] ?? 0;

test("Given elements drawn out of their lines' order, when the lane's groups are made, then they follow where each is drawn", () => {
  expect(
    groupsOf([BUILD, REACT, LICENSE], elementOf, drawnTopPxOf, undefined).map((group) => group.key),
  ).toEqual(["license", "build", "react"]);
});

test("Given elements whose places aren't measured yet, when the lane's groups are made, then they follow their lines", () => {
  expect(
    groupsOf([LICENSE, BUILD, C], elementOf, () => 0, undefined).map((group) => group.key),
  ).toEqual(["c", "build", "license"]);
});

test("Given a form on an element drawn above another of a later line, when the cards are made, then the form's card comes by where its element is drawn", () => {
  const drawn = groupsOf([BUILD, REACT], elementOf, drawnTopPxOf, undefined);
  expect(cardsOf(drawn, { element: 12, topPx: 240 }).map((card) => card.key)).toEqual([
    "form",
    "build",
    "react",
  ]);
});

const groups = groupsOf([A, C], elementOf, topPxOf, undefined);

const keysAt = (found: ReturnType<typeof groupsOf>) =>
  found.map((group) => [group.key, group.threads.map((each) => each.id)]);

test("Given the groups drawn before, when the lines of their threads move in the file, then each group keeps its key", () => {
  const moved = (each: Thread) => elementOf(each) + 3;
  expect(keysAt(groupsOf([A, C], moved, topPxOf, undefined, groups))).toEqual(keysAt(groups));
});

test("Given the groups drawn before, when a thread comes to an element before the one whose box was named after it, then the box keeps its key", () => {
  const was = groupsOf([A], elementOf, topPxOf, undefined);
  expect(keysAt(groupsOf([B, A], elementOf, topPxOf, undefined, was))).toEqual([["a", ["b", "a"]]]);
});

test("Given two boxes, when their threads come to one element with the second open, then the box of the open thread stays", () => {
  const was = groupsOf([C, A], elementOf, topPxOf, undefined);
  expect(keysAt(groupsOf([C, A], () => 7, topPxOf, "a", was))).toEqual([["a", ["a", "c"]]]);
});

test("Given one box of two threads, when they part with the second open, then the open thread keeps the box and the other gets a new one of its own", () => {
  const was = groupsOf([A, B], elementOf, topPxOf, undefined);
  const parted = (each: Thread) => (each.id === "a" ? 1 : 8);
  expect(keysAt(groupsOf([A, B], parted, topPxOf, "b", was))).toEqual([
    ["a+", ["a"]],
    ["a", ["b"]],
  ]);
});

test("Given groups and no form, when the cards are made, then each group is a card", () => {
  expect<unknown>(cardsOf(groups, undefined)).toEqual([
    { ...groups[0], kind: "threads" },
    { ...groups[1], kind: "threads" },
  ]);
});

test("Given a form on an element between the groups, when the cards are made, then the form's card comes before the first group on its element or after it", () => {
  expect(cardsOf(groups, { element: 3, topPx: 30 }).map((card) => card.key)).toEqual([
    "c",
    "form",
    "a",
  ]);
});

test("Given a form on the element of a group, when the cards are made, then the form's card comes before that group", () => {
  expect(cardsOf(groups, { element: 2, topPx: 20 }).map((card) => card.key)).toEqual([
    "form",
    "c",
    "a",
  ]);
});

test("Given a form below every group, when the cards are made, then the form's card comes last", () => {
  expect<unknown>(cardsOf(groups, { element: 9, topPx: 90 })).toEqual([
    { ...groups[0], kind: "threads" },
    { ...groups[1], kind: "threads" },
    { kind: "form", key: "form", topPx: 90 },
  ]);
});

test("Given a form, when the anchored card is asked, then it's the form's", () => {
  expect(anchorOf(groups, "a", true)).toBe("form");
});

test("Given an open thread and no form, when the anchored card is asked, then it's the group that holds it, or none where no group does", () => {
  expect([anchorOf(groups, "a", false), anchorOf(groups, "x", false)]).toEqual(["a", undefined]);
});

test("Given a group's card and the form's, when their threads are asked, then the group's threads, and none for the form", () => {
  const [first, form] = cardsOf(groups.slice(0, 1), { element: 9, topPx: 90 });
  expect([first && threadsIn(first), form && threadsIn(form)]).toEqual([[C], []]);
});
