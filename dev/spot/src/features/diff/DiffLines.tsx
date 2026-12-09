// How the page shows the diff of a file of the pull request: its unified diff as @pierre/diffs draws
// it, each line with its number on its side, colored by the file's language in the page's colors on
// the page's own ground, the unchanged lines that it leaves out expanding on the user's press, where
// the user picks a line of either side for a comment, and the selected lines marked.
import {
  FileDiff,
  hydratePartialDiff,
  parsePatchFiles,
  type OnDiffLineClickProps,
  type SupportedLanguages,
} from "@pierre/diffs";
import { createEffect, onSettled, Show } from "solid-js";
import Hint from "../../elements/Hint";
import { t } from "../../i18n/language";
import type { LineRange } from "../../state/feedback";
import { useScheme } from "../../state/preferences";
import type { Diff } from "../../state/pullRequest";
import { THEMES } from "../file/highlight";
import { languageOfDiff } from "./colors";
import { diffPicker } from "./diffPick";
import type { Row } from "./rows";

// The page's tokens, which the diff's shadow tree inherits, in place of @pierre/diffs's own face,
// size, ground, and mark of the selected lines, as the code lies on the page's own ground in the
// file too, as dev/spot/DESIGN.md says.
const PAGE_LOOK = `:host {
  --diffs-font-family: var(--font-mono);
  --diffs-font-size: var(--text-code);
  --diffs-line-height: var(--text-code--line-height);
  --diffs-bg: var(--color-sheet);
  --diffs-bg-selection-override: var(--color-mark);
}`;

// The side of the diff as @pierre/diffs names it, for each side that a comment's lines lie on.
const SIDES = { old: "deletions", new: "additions" } as const;

/**
 * Shows `diff`, the unified diff of the file at `path` as git writes it, with `selected` marked, or
 * says that the file has no change where it's "". Where `diff` holds the file's sides, a press
 * beside a hunk shows the unchanged lines that the diff leaves out there, as GitHub's Files changed
 * does, the sides holding the lines of the file that the hunks name. A pick of a line, on its number or on its
 * code where it ends no drag that selects text, calls `onPick` with that line alone and its side,
 * `old` for a removed line and `new` for any other; with Shift held, with the lines on that side
 * from the one picked before to this one, or the line alone where that one lies on the other side.
 * No line wraps: the lines scroll sideways together. Each line's code takes the colors of the
 * language that `path` names, as languageOfDiff() of colors.ts gives it, in the scheme in use.
 * `onRows` takes, as the diff shows, the function that gives the element of the row `row`, as
 * rowsOf() of rows.ts gives it, or undefined where the diff shows no such row, so what lies beside
 * the diff finds where each row is.
 */
export default function DiffLines(props: {
  path: string;
  diff: Diff;
  selected: LineRange | undefined;
  onPick: (range: LineRange) => void;
  onRows: (rowAt: (row: Row) => HTMLElement | undefined) => void;
}) {
  const [inUse] = useScheme();
  const linesOf = diffPicker();
  const pick = ({ lineNumber, lineType, event }: OnDiffLineClickProps) => {
    // A drag that selects text leaves it to copy.
    if (getSelection()?.isCollapsed === false) return;
    props.onPick(linesOf(lineNumber, lineType, event.shiftKey));
  };
  const view = new FileDiff({
    diffStyle: "unified",
    overflow: "scroll",
    disableFileHeader: true,
    theme: THEMES,
    themeType: inUse(),
    unsafeCSS: PAGE_LOOK,
    onLineClick: pick,
    onLineNumberClick: pick,
  });
  let host: HTMLDivElement | undefined;
  onSettled(() => () => view.cleanUp());
  createEffect(
    () => ({ diff: props.diff, path: props.path }),
    ({ diff: { diff, sides }, path }) => {
      const file = parsePatchFiles(diff)[0]?.files[0];
      if (file === undefined || host === undefined) return;
      file.lang = languageOfDiff(path) as SupportedLanguages;
      // The sides give @pierre/diffs the whole file, which it then expands between the hunks.
      if (sides !== null) {
        hydratePartialDiff("merge", file, {
          oldFile: { name: path, contents: sides.old },
          newFile: { name: path, contents: sides.new },
        });
      }
      view.render({ fileDiff: file, containerWrapper: host });
      props.onRows((row) => {
        // @pierre/diffs draws its rows in a shadow tree of its own, each line's code carrying its
        // number on its side, and its kind, a removed line being the only one of the old side.
        const kind = '[data-line-type="change-deletion"]';
        const shown = host?.querySelector("diffs-container")?.shadowRoot;
        return (
          shown?.querySelector<HTMLElement>(
            `[data-content] > [data-line="${row.line}"]${row.side === "old" ? kind : `:not(${kind})`}`,
          ) ?? undefined
        );
      });
    },
  );
  createEffect(
    () => props.selected,
    (range) =>
      view.setSelectedLines(
        range?.side === undefined
          ? null
          : {
              start: range.start,
              end: range.end,
              side: SIDES[range.side],
              endSide: SIDES[range.side],
            },
      ),
  );
  createEffect(inUse, (scheme) => view.setThemeType(scheme));
  return (
    <Show when={props.diff.diff !== ""} fallback={<Hint>{t("diff.same")}</Hint>}>
      <div
        class="py-2"
        ref={(element) => {
          host = element;
        }}
      />
    </Show>
  );
}
