// What the page does for a JSON file otherwise than for every file: it draws a file that parses as
// strict JSON as a document, and translates its prose by its source only where the translation
// keeps each part's path, and leaves the file's diff, and a file that doesn't parse, as code.
import { toast } from "@ui-sdk/solid/toast";
import { createEffect, createMemo } from "solid-js";
import { wordsOf } from "../../../i18n/language";
import type { Body, Kind } from "../../sheet/kind";
import { translatedLinesOf } from "../../sheet/translatedSource";
import { partsOf, placesOf } from "./document";
import JsonDocument from "./JsonDocument";
import { valueOf } from "./parse";
import { hasSamePaths } from "./samePaths";
import { words } from "./words";

const JSON_FILE = /\.json$/i;

const say = wordsOf(words);

export const json: Kind = {
  takes: (path) => JSON_FILE.test(path),
  file: (handed) => {
    const written = createMemo(async () => valueOf(handed.lines().join("\n")), {
      loadingValue: undefined,
    });
    const translatedLines = createMemo(() =>
      handed.translated() && written() !== undefined
        ? translatedLinesOf(handed.lines())
        : undefined,
    );
    const translated = createMemo(
      async () => {
        const lines = translatedLines();
        return lines === undefined ? undefined : { lines, value: await valueOf(lines.join("\n")) };
      },
      { loadingValue: undefined },
    );
    const keepsPaths = createMemo(() => {
      const value = written();
      const translation = translated();
      if (value === undefined || translation === undefined) return undefined;
      return hasSamePaths(value, translation.value);
    });
    createEffect(keepsPaths, (keeps) => {
      if (keeps === false) toast.info(say("otherPaths"));
    });
    const shown = () => (keepsPaths() === true ? translated() : undefined);
    const parts = createMemo(() => {
      const value = shown()?.value ?? written();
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
    // TODO(rn@ccpm): task 005 gives the file's diff a Translate by translatedDiffOf().
    return {
      renders: () => (written() === undefined ? undefined : true),
      translates: () => written() !== undefined,
      look: () => (drawn() === undefined ? "written" : "rendered"),
      body: () => (drawn() === undefined ? undefined : document),
      shown: () => shown()?.lines,
      elements: () => {
        const placed = drawn();
        return placed === undefined ? undefined : placesOf(placed);
      },
    };
  },
};
