// What the page does for a JSON file otherwise than for every file: it draws a file that parses as
// strict JSON as a document, and holds each line of its translation to the rule of lineRule.ts, and
// shows the file's diff, and a file that doesn't parse, whose parts have no path, as code.
import { createMemo } from "solid-js";
import type { Body, Kind } from "../../sheet/kind";
import { translatesDiff, translatesFile } from "../../sheet/translatedSource";
import { partsOf, placesOf } from "./document";
import JsonDocument from "./JsonDocument";
import { lineRuleOf } from "./lineRule";
import { valueOf } from "./parse";

const JSON_FILE = /\.json$/i;

export const json: Kind = {
  takes: (path) => JSON_FILE.test(path),
  file: (handed) => {
    const written = createMemo(async () => valueOf(handed.lines().join("\n")), {
      loadingValue: undefined,
    });
    const { shown, ...source } = translatesFile(handed, lineRuleOf);
    const translated = createMemo(
      async () => {
        const lines = shown();
        return lines && valueOf(lines.join("\n"));
      },
      { loadingValue: undefined },
    );
    const parts = createMemo(() => {
      const value = translated() ?? written();
      return value === undefined ? undefined : partsOf(value);
    });
    const drawn = () => (handed.rendered() ? parts() : undefined);
    const document: Body = (selected, onPick) => (
      <JsonDocument
        path={handed.path}
        parts={drawn() ?? []}
        selected={selected()}
        onPick={onPick}
      />
    );
    return {
      renders: () => (written() === undefined ? undefined : true),
      ...source,
      look: () => (drawn() === undefined ? "written" : "rendered"),
      body: () => (drawn() === undefined ? undefined : document),
      shown,
      elements: () => {
        const placed = drawn();
        return placed === undefined ? undefined : placesOf(placed);
      },
    };
  },
  diff: (handed) => translatesDiff(handed, lineRuleOf),
};
