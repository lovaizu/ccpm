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
 * own part only in some states, such as a text file's paragraphs only while translated.
 */
export type Parts = {
  /** The views offer the switch between Source and Rendered only for a kind that gives this. */
  renders?: true;
  translates?: Accessor<boolean>;
  look?: Accessor<SheetLook>;
  body?: Accessor<Body | undefined>;
};

export type FileParts = Parts & {
  /** The kind's own controls, which the header shows between Translate and the switch. */
  header?: () => JSX.Element;
  /** Undefined lays the threads beside the file's lines. */
  elements?: Accessor<SheetElement[] | undefined>;
};

/** Sheet's own functions, for a diff that the threads lie beside otherwise than by its rows. */
type DiffPlaces = {
  elementOn: (range: LineRange | undefined) => number;
  frameOf: (sheet: HTMLElement, element: number) => HTMLElement | undefined;
  selectedOf: (lines: LineRange | undefined) => LineRange | undefined;
};

export type DiffParts = Parts & { places?: Accessor<DiffPlaces | undefined> };

/**
 * A view calls `file` or `diff` once, as it opens a file of the kind, in its own scope, so that a
 * part keeps its state for that view alone, such as whether Point is on, and ends with it.
 */
export type Kind = {
  takes: (path: string) => boolean;
  file?: (handed: FileHanded) => FileParts;
  diff?: (handed: DiffHanded) => DiffParts;
};
