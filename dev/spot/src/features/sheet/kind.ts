import type { JSX } from "@solidjs/web";
import type { Accessor } from "solid-js";
import type { LineRange } from "../../../../../plugins/spot/contract/thread";
import type { Diff } from "../../../../../plugins/spot/contract/reads";
import type { Element as SheetElement } from "./element";
import type { OpenFile } from "./open";
import type { Frame } from "./textPick";

export const FILE_HEADER = 0;

export type FramedFile = OpenFile & {
  htmlAddress: (path: Accessor<string>) => Accessor<string>;
  hearChanges: (take: (path: string | undefined) => void) => () => void;
};

export type FileHanded = FramedFile & { lines: Accessor<string[]> };

type DiffHanded = FramedFile & { diff: Accessor<Diff> };

type SheetLook = "written" | "rendered" | "filled";

export type Body = (
  selected: Accessor<LineRange | undefined>,
  onPick: (range: LineRange) => void,
) => JSX.Element;

export type Parts = {
  renders?: Accessor<true | undefined>;
  translates?: Accessor<boolean>;
  isTranslating?: Accessor<boolean>;
  look?: Accessor<SheetLook>;
  body?: Accessor<Body | undefined>;
  header?: () => JSX.Element;
};

export type FileParts = Parts & {
  shown?: Accessor<string[] | undefined>;
  elements?: Accessor<SheetElement[] | undefined>;
};

export type DiffPlaces = {
  elementOn: (range: LineRange | undefined) => number;
  frameOf: (sheet: HTMLElement, element: number) => HTMLElement | undefined;
  framesIn: (sheet: HTMLElement) => Frame[];
  selectedOf: (lines: LineRange | undefined) => LineRange | undefined;
};

export type DiffParts = Parts & {
  shown?: Accessor<Diff | undefined>;
  places?: Accessor<DiffPlaces | undefined>;
};

export type Kind = {
  takes: (path: string) => boolean;
  file?: (handed: FileHanded) => FileParts;
  diff?: (handed: DiffHanded) => DiffParts;
};
