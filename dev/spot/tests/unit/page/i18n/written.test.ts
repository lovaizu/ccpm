import { expect, test } from "bun:test";
import { writtenIn } from "../../../../src/i18n/written";

test("Given prose in Japanese, when its language is read, then it's Japanese", () => {
  expect(writtenIn(["このファイルは開いてすぐ読めます。"])).toBe("ja");
});

test("Given prose in English, when its language is read, then it's English", () => {
  expect(writtenIn(["This file reads as soon as it opens."])).toBe("en");
});

test("Given prose in English that quotes a word in Japanese, when its language is read, then it's English", () => {
  expect(writtenIn(["The button reads 保存 on a page in Japanese."])).toBe("en");
});

test("Given prose in Japanese that names terms in English, when its language is read, then it's Japanese", () => {
  expect(writtenIn(["Claude Code の Haiku で spot のページを訳します。"])).toBe("ja");
});

test("Given as many Japanese characters as English words, when its language is read, then it's English", () => {
  expect(writtenIn(["保 save"])).toBe("en");
});

test("Given one Japanese character more than English words, when its language is read, then it's Japanese", () => {
  expect(writtenIn(["保存 save"])).toBe("ja");
});

test("Given a block in Japanese and short headings in English, when their language is read, then it's the language of their letters together, Japanese", () => {
  expect(
    writtenIn(["Usage", "Install", "このプラグインはページの言葉で読めるようにします。"]),
  ).toBe("ja");
});

test("Given prose with no letter, when its language is read, then it's none", () => {
  expect(writtenIn(["123", "🎉 --"])).toBeUndefined();
});

test("Given no prose, when its language is read, then it's none", () => {
  expect(writtenIn([])).toBeUndefined();
});
