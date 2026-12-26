// How the page shows the unified diff of a file of the pull request, as @pierre/diffs draws it in the
// page's look, where the user picks lines of either side for a comment.
import {
  FileDiff,
  hydratePartialDiff,
  parsePatchFiles,
  type OnDiffLineClickProps,
} from "@pierre/diffs";
import { createEffect, onSettled, Show, untrack } from "solid-js";
import Hint from "../../elements/Hint";
import { useWords } from "../../i18n/words";
import type { LineRange } from "../../../../../plugins/spot/contract/thread";
import type { Scheme } from "../../../../../plugins/spot/contract/preferences";
import type { Point } from "../../elements/CopiedNotice";
import type { Diff } from "../../../../../plugins/spot/contract/reads";
import { THEMES } from "../sheet/highlight";
import { languageOfDiff } from "./colors";
import { linesSelected, type Selected } from "../sheet/textPick";
import { diffPicker, framesOfDiff, isInDiff } from "./diffPick";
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

const SIDES = { old: "deletions", new: "additions" } as const;

/** `onRows` is so that what lies beside the diff finds where each row is. */
export default function DiffLines(props: {
  path: string;
  diff: Diff;
  scheme: Scheme;
  onCopy: (text: string, at: Point) => void;
  selected: LineRange | undefined;
  onPick: (range: LineRange) => void;
  onSelect: (range: LineRange) => void;
  onRows: (rowAt: (row: Row) => HTMLElement | undefined) => void;
}) {
  const t = useWords();
  const linesOf = diffPicker();
  let host: HTMLDivElement | undefined;
  const shownRows = () => host?.querySelector("diffs-container")?.shadowRoot ?? undefined;
  // The page's selection names its nodes in the diff's shadow tree only as composed ranges give
  // them, while it reads as collapsed to the page.
  const selected = (): Selected | undefined => {
    const shown = shownRows();
    const selection = getSelection();
    if (shown === undefined || selection === null) return undefined;
    const range = selection.getComposedRanges({ shadowRoots: [shown] })[0];
    if (range === undefined || range.collapsed || !isInDiff(shown, range)) return undefined;
    return { range, backward: selection.direction === "backward" };
  };
  const pick = ({ lineNumber, lineType, event }: OnDiffLineClickProps) => {
    if (selected() !== undefined) return;
    props.onPick(linesOf(lineNumber, lineType, event.shiftKey));
  };
  const view = new FileDiff({
    diffStyle: "unified",
    overflow: "scroll",
    disableFileHeader: true,
    theme: THEMES,
    themeType: untrack(() => props.scheme),
    unsafeCSS: PAGE_LOOK,
    onLineClick: pick,
    onLineNumberClick: pick,
  });
  const selectText = (event: MouseEvent) => {
    const shown = shownRows();
    const now = selected();
    const lines = shown && now && linesSelected(now, framesOfDiff(shown));
    if (lines === undefined) return;
    props.onCopy(lines.text, { x: event.clientX, y: event.clientY });
    props.onSelect(lines);
  };
  onSettled(() => () => view.cleanUp());
  createEffect(
    () => ({ diff: props.diff, path: props.path }),
    ({ diff: { diff, sides }, path }) => {
      const file = parsePatchFiles(diff)[0]?.files[0];
      if (file === undefined || host === undefined) return;
      file.lang = languageOfDiff(path);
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
        return (
          shownRows()?.querySelector<HTMLElement>(
            `[data-content] > [data-line="${row.lineFrom1}"]${row.side === "old" ? kind : `:not(${kind})`}`,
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
  createEffect(
    () => props.scheme,
    (scheme) => view.setThemeType(scheme),
  );
  return (
    <Show when={props.diff.diff !== ""} fallback={<Hint>{t("diff.same")}</Hint>}>
      <div
        class="py-2"
        ref={(element) => {
          host = element;
        }}
        onClick={selectText}
      />
    </Show>
  );
}
