function changesOf(count: number): string {
  return count === 1 ? "1 change" : `${count} changes`;
}

const en = {
  point: "Point",
  changesGroup: "Changes",
  changes: changesOf,
  changeAt: (at: number, of: number) => `${at} of ${of} on the page`,
  onlyInSource: (count: number) => `${count} only in Source`,
  allOnlyInSource: (count: number) => `${changesOf(count)}, only in Source`,
  stylesChanged: "Styles changed, so parts with no outline may look different too",
  hiddenNear: (heading: string) => `Hidden now, near “${heading}”`,
  hiddenAtLine: (line: number) => `Hidden now, at line ${line}`,
  pickedChanged:
    "spot: this file changed after the page showed it, so the part you picked may be on other lines now. Pick again once the page shows the file as it is now.",
  pickedOutside:
    "spot: the part you picked lies in no element that the file's source writes, so it has no lines to comment on. Pick a part inside one, or press + for the whole file.",
};

const ja: typeof en = {
  point: "ポイント",
  changesGroup: "変更箇所",
  changes: (count: number) => `変更${count}件`,
  changeAt: (at: number, of: number) => `画面の変更${of}件中${at}件目`,
  onlyInSource: (count: number) => `ソースのみ${count}件`,
  allOnlyInSource: (count: number) => `変更${count}件（ソースのみ）`,
  stylesChanged: "スタイルも変更されたため、枠のない所も見た目が変わっている可能性があります",
  hiddenNear: (heading: string) => `今は非表示: 「${heading}」の近く`,
  hiddenAtLine: (line: number) => `今は非表示: ${line}行目`,
  pickedChanged:
    "spot: ページが表示したあとにこのファイルが変わったため、選んだ部分は今は別の行にあるかもしれません。ページが今のファイルを表示してから、もう一度選んでください。",
  pickedOutside:
    "spot: 選んだ部分は、ファイルのソースが書くどの要素にも入っていないため、コメントする行がありません。要素の中の部分を選ぶか、+ でファイル全体にコメントしてください。",
};

export const words = { en, ja };
