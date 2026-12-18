// The words that bell says to the user itself, in the user's language, so that no line above the
// prompt is English to a user who writes Japanese. They lie here and nowhere else; the scripts' own
// lie in domain/scripts/words.py, which reads the same setting.
import type { Engine, Stage } from "./kinds";

export type Language = "ja" | "en";

export type Thing = "point" | "notice" | "turn" | "pieceLine" | "piece";

const EN_THING: Record<Thing, string> = {
  point: "a point",
  notice: "a notice",
  turn: "a turn",
  pieceLine: "a piece's line",
  piece: "a piece",
};
const JA_THING: Record<Thing, string> = {
  point: "確認待ちの項目",
  notice: "通知",
  turn: "番の状態",
  pieceLine: "piece の行",
  piece: "piece",
};

export type Words = {
  stage: Record<Stage, string>;
  age: (minutes: number) => string;
  more: (count: number) => string;
  said: string;
  /** The wait or the CI watch ended with a code. */
  ended: (which: "wait" | "watch", code: number, said: string) => string;
  notANotice: (line: string) => string;
  agentGone: string;
  couldNotSettle: (why: string) => string;
  couldNotSay: (why: string) => string;
  couldNotGive: (why: string) => string;
  couldNotTellPoint: (why: string) => string;
  /** A script ended with a code and said nothing. */
  silentExit: (command: string, code: number) => string;
  notRead: (what: Thing, line: string) => string;

  noRepository: string;
};

const EN: Words = {
  stage: {
    working: "working",
    settling: "pair is handling it",
    "asks-you": "waiting for your answer",
    restarting: "starting anew",
    stopped: "stopped",
  },
  age: (minutes) => (minutes === 0 ? "just now" : `${minutes} min`),
  more: (count) => `+${count} more`,
  said: "The piece said:",
  ended: (which, code, said) =>
    `The ${which === "wait" ? "wait" : "CI watch"} ended with exit ${code}: ${said}`,
  notANotice: (line) => `The wait printed a line that is not a notice: ${line}`,
  agentGone:
    "The notice agent's session is gone, so that it settled no notice it was given before.",
  couldNotSettle: (why) => `bell couldn't settle after the notice agent's turn ended: ${why}`,
  couldNotSay: (why) => `pair: the notice agent's turn ended and bell couldn't say so: ${why}`,
  couldNotGive: (why) => `The notice agent couldn't take a notice: ${why}`,
  couldNotTellPoint: (why) => `bell couldn't tell whether a point is open: ${why}`,
  silentExit: (command, code) => `${command} ended with exit ${code} and said nothing`,
  notRead: (what, line) => `pair printed a line that is not ${EN_THING[what]}: ${line}`,
  noRepository: "a watch needs a repository to watch, and none was given",
};

const JA: Words = {
  stage: {
    working: "作業中",
    settling: "pair が対応中",
    "asks-you": "あなたの返事待ち",
    restarting: "やり直し中",
    stopped: "止まっています",
  },
  age: (minutes) => (minutes === 0 ? "たった今" : `${minutes}分`),
  more: (count) => `ほか${count}件`,
  said: "作業側の発言:",
  ended: (which, code, said) =>
    `${which === "wait" ? "通知の待機" : "CI の監視"}が終了コード ${code} で終わりました: ${said}`,
  notANotice: (line) => `通知の待機が、通知ではない行を出力しました: ${line}`,
  agentGone: "通知担当のセッションが消えたため、それまでに渡した通知は片づけられていません。",
  couldNotSettle: (why) =>
    `通知担当の番が終わったあと、bell は通知を片づけられませんでした: ${why}`,
  couldNotSay: (why) =>
    `pair: 通知担当の番が終わりましたが、bell はそれを知らせられませんでした: ${why}`,
  couldNotGive: (why) => `通知担当が通知を受け取れませんでした: ${why}`,
  couldNotTellPoint: (why) => `bell は、確認待ちの項目があるかどうかを調べられませんでした: ${why}`,
  silentExit: (command, code) => `${command} が終了コード ${code} で終わり、何も出力しませんでした`,
  notRead: (what, line) => `pair が${JA_THING[what]}ではない行を出力しました: ${line}`,
  noRepository: "CI の監視にはリポジトリが必要ですが、渡されていません",
};

/** Any value that names Japanese, as the `language` setting is free text; anything else or none is English. */
export function languageOf(value: unknown): Language {
  const text = String(value ?? "")
    .trim()
    .toLowerCase();
  const isJapanese =
    text === "ja" || text.startsWith("ja-") || text.includes("japanese") || text.includes("日本語");
  return isJapanese ? "ja" : "en";
}

export function wordsIn(language: Language): Words {
  return language === "ja" ? JA : EN;
}

export async function wordsOf($: Engine): Promise<Words> {
  return wordsIn(languageOf(await $.settings.read({ key: "language" })));
}
