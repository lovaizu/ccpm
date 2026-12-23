// What the page does for a JSON file otherwise than for every file: it draws a file that parses as
// strict JSON as a document, and translates its prose by its source, each run only where its
// translation keeps each part's path, and shows the file's diff, and a file that doesn't parse,
// whose parts have no path, as code.
import { toast } from "@ui-sdk/solid/toast";
import { createEffect, createMemo } from "solid-js";
import { wordsOf } from "../../../i18n/language";
import type { Body, Kind } from "../../sheet/kind";
import { type TranslatedRun, withRuns } from "../../sheet/runs";
import { translatedRunsOf, translatesDiff } from "../../sheet/translatedSource";
import { partsOf, placesOf } from "./document";
import JsonDocument from "./JsonDocument";
import { type Value, valueOf } from "./parse";
import { runsKeepingPaths } from "./samePaths";
import { words } from "./words";

const JSON_FILE = /\.json$/i;

const say = wordsOf(words);

type Translated = { lines: string[]; value: Value | undefined; moved: TranslatedRun[] };

// A file that doesn't parse has no part with a path to keep, so each of its runs shows translated.
async function translatedFrom(
  written: Value | undefined,
  lines: string[],
  runs: TranslatedRun[],
): Promise<Translated> {
  if (written === undefined) return { lines: withRuns(lines, runs), value: undefined, moved: [] };
  const { kept, moved } = await runsKeepingPaths(written, lines, runs);
  const translated = withRuns(lines, kept);
  return { lines: translated, value: await valueOf(translated.join("\n")), moved };
}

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
        const [value, translated] = [written(), runs()];
        return translated === undefined
          ? undefined
          : translatedFrom(value, handed.lines(), translated);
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
          const lines = `${start}-${end}`;
          if (told.has(lines)) continue;
          told.add(lines);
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
  diff: translatesDiff,
};
