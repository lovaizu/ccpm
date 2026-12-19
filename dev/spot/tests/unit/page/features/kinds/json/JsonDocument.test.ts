import "../../../browser";
import { expect, test } from "bun:test";
import { createComponent } from "@solidjs/web";
import { flush } from "solid-js";
import JsonDocument from "../../../../../../src/features/kinds/json/JsonDocument";
import { partsOf } from "../../../../../../src/features/kinds/json/document";
import { valueOf } from "../../../../../../src/features/kinds/json/parse";
import type { LineRange } from "../../../../../../src/state/feedback";
import { mount } from "../../../mount";

async function picksOf(text: string, lineFrom1: number): Promise<LineRange[]> {
  const value = await valueOf(text);
  if (value === undefined) throw new Error("the case's JSON isn't strict JSON");
  const picks: LineRange[] = [];
  const shown = await mount(() =>
    createComponent(JsonDocument, {
      path: "deep.json",
      parts: partsOf(value),
      selected: undefined,
      onPick: (range) => picks.push(range),
    }),
  );
  const number = [...shown.querySelectorAll("button")].find(
    (button) => button.textContent === String(lineFrom1),
  );
  if (number === undefined) throw new Error(`no number ${lineFrom1} shows`);
  number.click();
  flush();
  return picks;
}

const DEEP = ["{", '  "a": {', '    "b": {', '      "c": 1', "    }", "  }", "}"].join("\n");

test("Given a JSON document with a heading nested in another, when the user presses the nested heading's number, then it picks the nested heading's part alone", async () => {
  expect(await picksOf(DEEP, 3)).toEqual([{ start: 3, end: 5, jsonPath: "a.b" }]);
});

test("Given a JSON document with a top-level heading, when the user presses its number, then it picks the heading's part", async () => {
  expect(await picksOf(DEEP, 2)).toEqual([{ start: 2, end: 6, jsonPath: "a" }]);
});
