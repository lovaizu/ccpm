// What a kind of file may give the file and diff views, and what the views hand it, each part that a
// kind leaves out falling back to what the views do for every file.
import type { JSX } from "@solidjs/web";
import type { Accessor } from "solid-js";
import type { LineRange } from "../../state/feedback";
import type { Diff } from "../../state/pullRequest";
import type { Element as SheetElement } from "./element";

type Handed = {
  path: string;
  /** The view that the user keeps, which a kind that gives no rendered view reads as the source. */
  rendered: Accessor<boolean>;
  translated: Accessor<boolean>;
};

type FileHanded = Handed & { lines: Accessor<string[]> };

type DiffHanded = Handed & { diff: Accessor<Diff> };

/** `filled` is a frame that fills the pane on a rendered file's ground, as an HTML file shows. */
type SheetLook = "written" | "rendered" | "filled";

export type Body = (
  selected: Accessor<LineRange | undefined>,
  onPick: (range: LineRange) => void,
) => JSX.Element;

/**
 * An accessor that gives undefined falls back, as a part left out does, so that a kind shows its
 * own part only in some states, such as a file rendered only in the Rendered view.
 */
export type Parts = {
  /** The views offer the switch between Source and Rendered only while a kind gives this true. */
  renders?: Accessor<true | undefined>;
  translates?: Accessor<boolean>;
  // TODO(rn@ccpm): 003 gives this for a rendered Markdown file and its diff, 004 for a rendered HTML
  // file, and 005 for every other view.
  /**
   * Whether a translation that the view asked for is still on its way. Undefined in a view that
   * doesn't yet translate by the model that the user picks.
   */
  isTranslating?: Accessor<boolean | undefined>;
  look?: Accessor<SheetLook>;
  body?: Accessor<Body | undefined>;
};

export type FileParts = Parts & {
  /**
   * The lines that the view draws in place of the file's where the kind gives no body, line for
   * line, such as the file in the page's language.
   */
  shown?: Accessor<string[] | undefined>;
  /** The kind's own controls, which the header shows between Translate and the switch. */
  header?: () => JSX.Element;
  /**
   * The places that the threads lie beside, each the frame in `body` that carries its `atFrom1` as
   * `data-line`, so that a body of the kind's own carries it on each frame, or its threads lie at the
   * sheet's top. Undefined makes each line a place, its frame carrying the line's number, and an
   * empty list lays every thread beside the file's header, as a rendered HTML file does.
   */
  elements?: Accessor<SheetElement[] | undefined>;
};

/** Sheet's own functions, on the places that the threads lie beside in a diff. */
export type DiffPlaces = {
  elementOn: (range: LineRange | undefined) => number;
  frameOf: (sheet: HTMLElement, element: number) => HTMLElement | undefined;
  selectedOf: (lines: LineRange | undefined) => LineRange | undefined;
};

export type DiffParts = Parts & {
  /**
   * The diff that the view draws in place of the file's where the kind gives no body, row for row,
   * such as the diff in the page's language.
   */
  shown?: Accessor<Diff | undefined>;
  /** For a diff that the threads lie beside otherwise than by its rows. */
  places?: Accessor<DiffPlaces | undefined>;
};

/**
 * A view calls `file` or `diff` once, as it opens a file of the kind, in its own scope, so that a
 * part keeps its state for that view alone, such as whether Point is on, and ends with it.
 */
export type Kind = {
  takes: (path: string) => boolean;
  file?: (handed: FileHanded) => FileParts;
  diff?: (handed: DiffHanded) => DiffParts;
};
