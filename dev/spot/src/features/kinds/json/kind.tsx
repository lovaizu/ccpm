// What the page does for a JSON file otherwise than for every file: it draws a file that parses as
// strict JSON as a document, and translates its prose by its source, each run only where its
// translation keeps each part's path, and leaves the file's diff, and a file that doesn't parse,
// whose parts have no path, as code.
import { toast } from "@ui-sdk/solid/toast";
import { createEffect, createMemo } from "solid-js";
import { wordsOf } from "../../../i18n/language";
import type { Body, Kind } from "../../sheet/kind";
import { withRuns } from "../../sheet/runs";
import { translatedRunsOf } from "../../sheet/translatedSource";
import { partsOf, placesOf } from "./document";
import JsonDocument from "./JsonDocument";
import { valueOf } from "./parse";
import { runsKeepingPaths } from "./samePaths";
import { words } from "./words";

const JSON_FILE = /\.json$/i;

const say = wordsOf(words);

export const json: Kind = {
  takes: (path) => JSON_FILE.test(path),
  file: (handed) => {
    const written = createMemo(async () => valueOf(handed.lines().join("\n")), {
      loadingValue: undefined,
    });
    const runs = createMemo(() =>
      handed.translated() ? translatedRunsOf(handed.lines()) : undefined,
    );
    const shown = createMemo(
      async () => {
        const value = written();
        const translated = runs();
        if (translated === undefined) return undefined;
        const source = handed.lines();
        if (value === undefined) {
          return { lines: withRuns(source, translated), value: undefined, moved: [] };
        }
        const { kept, moved } = await runsKeepingPaths(value, source, translated);
        const lines = withRuns(source, kept);
        return { lines, value: await valueOf(lines.join("\n")), moved };
      },
      { loadingValue: undefined },
    );
    // Each run is told of once, as each other run's translation that comes judges the runs again.
    const told = new Set<string>();
    createEffect(
      () => shown()?.moved,
      (moved) => {
        for (const run of moved ?? []) {
          const { start, end } = run.linesFrom1;
          if (told.has(`${start}-${end}`)) continue;
          told.add(`${start}-${end}`);
          toast.info(say("otherPaths", start, end));
        }
      },
    );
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
      translates: () => true,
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
