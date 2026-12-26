// What a view and the kinds are given of the open file.
import type { Accessor } from "solid-js";
import type { Language } from "../../../../../plugins/spot/contract/languages";
import type { TranslationModel } from "../../../../../plugins/spot/contract/models";
import type { Scheme } from "../../../../../plugins/spot/contract/preferences";
import type { Open } from "../../../../../plugins/spot/contract/view";
import type { Point } from "../../elements/CopiedNotice";
import type { ReadImage } from "../../elements/FileImage";
import type { FileLinks } from "../../elements/Markdown";
import type { FileProse } from "./fileProse";

export type FileTranslation = {
  of: (text: string) => string | undefined;
  isComing: () => boolean;
};

/**
 * Read where a computation runs, so that a file is asked for again once the user picks another
 * language or model.
 */
export type Translate = {
  /** Undefined for a file that needs no translation. */
  file(file: FileProse): FileTranslation | undefined;
  /** The sides go as one file, so that they share its names, and what stands on both goes once. */
  sides(sides: readonly [FileProse, ...FileProse[]]): FileTranslation;
};

export type OpenFile = {
  path: string;
  onClose(): void;
  rendered: Accessor<boolean>;
  onRendered(on: boolean): void;
  translated: Accessor<boolean>;
  onTranslated(on: boolean): void;
  model: Accessor<TranslationModel>;
  onModel(): Promise<void>;
  translate: Translate;
  card: Accessor<Open | undefined>;
  onCard(card: Open | undefined): void;
  lane: { widthPx: Accessor<number | undefined>; onWidthPx(px: number): void };
  /** The button that shows the list again then lies over the file's header, which makes room. */
  filesHidden: Accessor<boolean>;
  links: FileLinks;
  image: ReadImage;
  heading: Accessor<string | undefined>;
  onLanded(): void;
  language: Accessor<Language>;
  scheme: Accessor<Scheme>;
  onCopy(text: string, at: Point): void;
};
