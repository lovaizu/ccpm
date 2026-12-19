// What the page does for a JSON file otherwise than for every file: it draws a file that parses as
// strict JSON as a document, and leaves the file's diff, and a file that doesn't parse, as code.
import { createMemo } from "solid-js";
import type { Body, Kind } from "../../sheet/kind";
import { partsOf, placesOf } from "./document";
import JsonDocument from "./JsonDocument";
import { valueOf } from "./parse";

export const json: Kind = {
  takes: () => {
    throw new Error("TODO(rn@ccpm): json.takes, a file named .json in upper or lower case");
  },
  file: (handed) => {
    const parts = createMemo(
      async () => {
        const value = await valueOf(handed.lines().join("\n"));
        return value === undefined ? undefined : partsOf(value);
      },
      { loadingValue: undefined },
    );
    const drawn = () => (handed.rendered() ? parts() : undefined);
    const document: Body = (selected, onPick) => (
      <JsonDocument parts={drawn() ?? []} selected={selected()} onPick={onPick} />
    );
    return {
      renders: () => (parts() === undefined ? undefined : true),
      look: () => (drawn() === undefined ? "written" : "rendered"),
      body: () => (drawn() === undefined ? undefined : document),
      elements: () => {
        const shown = drawn();
        return shown === undefined ? undefined : placesOf(shown);
      },
    };
  },
};
