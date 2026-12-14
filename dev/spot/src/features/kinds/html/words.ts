// The words that only an HTML file's view shows, in each language of the page.

const en = {
  point: "Point",
  pickedChanged:
    "spot: this file changed after the page showed it, so the part you picked may be on other lines now. Pick again once the page shows the file as it is now.",
  pickedOutside:
    "spot: the part you picked lies in no element that the file's source writes, so it has no lines to comment on. Pick a part inside one, or press + for the whole file.",
};

const ja: typeof en = {
  point: "ポイント",
  pickedChanged:
    "spot: ページが表示したあとにこのファイルが変わったため、選んだ部分は今は別の行にあるかもしれません。ページが今のファイルを表示してから、もう一度選んでください。",
  pickedOutside:
    "spot: 選んだ部分は、ファイルのソースが書くどの要素にも入っていないため、コメントする行がありません。要素の中の部分を選ぶか、+ でファイル全体にコメントしてください。",
};

export const words = { en, ja };
