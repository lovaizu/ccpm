// What the page does for a JSON file otherwise than for every file: it draws a file that parses as
// strict JSON as a document, and leaves the file's diff, and a file that doesn't parse, as code.
import { createMemo } from "solid-js";
import type { Body, Kind } from "../../sheet/kind";
import { partsOf, placesOf } from "./document";
import JsonDocument from "./JsonDocument";
import { valueOf } from "./parse";

const JSON_FILE = /\.json$/i;

export const json: Kind = {
  takes: (path) => JSON_FILE.test(path),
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
      <JsonDocument
        path={handed.path}
        parts={drawn() ?? []}
        selected={selected()}
        onPick={onPick}
      />
    );
    // TODO(rn@ccpm): task 003 gives the file a Translate, which draws its document and its lines
    // from sheet/translatedSource.ts's translatedLinesOf() where samePaths.ts's hasSamePaths()
    // finds that the translation names each part by the file's path, and otherwise shows the file
    // as written and says why; task 005 gives its diff a Translate by translatedDiffOf().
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
