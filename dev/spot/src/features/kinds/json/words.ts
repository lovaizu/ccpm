// The words that only a JSON file's view shows, in each language of the page.

const en = {
  otherPaths: (start: number, end: number) =>
    `spot: the translation of lines ${start}-${end} names this file's parts by other paths, so those lines show as written`,
};

const ja: typeof en = {
  otherPaths: (start, end) =>
    `spot: ${start}〜${end} 行目の訳ではこのファイルの部分が別のパスになるため、その行を書かれたまま表示します`,
};

export const words = { en, ja };
