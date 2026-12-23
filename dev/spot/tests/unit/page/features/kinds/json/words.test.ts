import { expect, test } from "bun:test";
import { words } from "../../../../../../src/features/kinds/json/words";

test("Given a run of lines 4 to 5 whose translation moves a part to another path, when the user is told why, then each language names the run's lines", () => {
  expect([words.en.otherPaths(4, 5), words.ja.otherPaths(4, 5)]).toEqual([
    "spot: the translation of lines 4-5 names this file's parts by other paths, so those lines show as written",
    "spot: 4〜5 行目の訳ではこのファイルの部分が別のパスになるため、その行を書かれたまま表示します",
  ]);
});
