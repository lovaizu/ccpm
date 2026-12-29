import type { Accessor } from "solid-js";
import type { Language } from "../../../../../plugins/spot/contract/languages";
import type { TranslationModel } from "../../../../../plugins/spot/contract/models";
import type { Scheme } from "../../../../../plugins/spot/contract/preferences";
import type { Open } from "../../../../../plugins/spot/contract/view";
import type { Point } from "../../elements/notices/CopiedNotice";
import type { ReadImage } from "../../elements/images/FileImage";
import type { FileLinks } from "../../elements/markdownView/Markdown";
import type { FileProse } from "../prose/fileProse";

export type FileTranslation = {
  of: (text: string) => string | undefined;
  isComing: () => boolean;
};

export type Translate = {
  file(file: FileProse): FileTranslation | undefined;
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
  filesHidden: Accessor<boolean>;
  links: FileLinks;
  image: ReadImage;
  heading: Accessor<string | undefined>;
  onLanded(): void;
  language: Accessor<Language>;
  scheme: Accessor<Scheme>;
  onCopy(text: string, at: Point): void;
};
