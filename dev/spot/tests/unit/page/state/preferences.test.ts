import { asked, notices, reply, settle } from "../browser";
import { afterEach, expect, test } from "bun:test";
import { createRoot, flush } from "solid-js";
import { language } from "../../../../src/i18n/language";
import {
  keepWidthPx,
  nextModel,
  nextScheme,
  nextTranslationModel,
  preferencesOf,
  restorePreferences,
  scheme,
  useFilesHidden,
  useLanguage,
  useModel,
  useScheme,
  useTranslationModel,
  widthPxOf,
} from "../../../../src/state/preferences";
import { thrown } from "../../thrown";

// So that each case starts from the system's scheme, the browser's language and no preference.
afterEach(() => {
  scheme.set("system");
  restorePreferences({});
  flush();
});

test("Given preferences of the scheme sepia, when the page takes them, then it refuses, saying it can't read them and why", () => {
  expect(thrown(() => preferencesOf({ scheme: "sepia" }))).toEqual({
    type: Error,
    message:
      'spot: the server sent preferences that the page can\'t read: the preference "scheme" must be "system", "light", or "dark", or left out, not "sepia"',
  });
});

test("Given the preferences the server kept, when the page takes them, then it shows their scheme, language and widths", () => {
  restorePreferences({ scheme: "dark", language: "ja", files: 240, lane: 320 });
  flush();
  const shown = [scheme.get().value, language(), widthPxOf("files"), widthPxOf("lane")];
  scheme.set("system");
  restorePreferences({});
  flush();
  expect(shown).toEqual(["dark", "ja", 240, 320]);
});

test("Given the system's scheme and no preference kept, when the page takes them, then it keeps the system's scheme and the browser's language", () => {
  scheme.set("system");
  restorePreferences({});
  flush();
  expect([scheme.get().value, language(), widthPxOf("files")]).toEqual(["system", "en", undefined]);
});

test("Given each scheme, when the next is asked, then Light follows System, Dark follows Light, and System follows Dark", () => {
  expect([nextScheme("system"), nextScheme("light"), nextScheme("dark")]).toEqual([
    "light",
    "dark",
    "system",
  ]);
});

test("Given the system's scheme, when the user turns the scheme, then the page turns Light and the server keeps it", async () => {
  restorePreferences({});
  flush();
  asked.length = 0;
  reply("PUT /api/preferences");
  const [inUse, turn] = createRoot(() => useScheme());
  turn();
  flush();
  await settle();
  expect([inUse(), asked.map((each) => [each.path, each.body])]).toEqual([
    "light",
    [["/api/preferences", '{"scheme":"light"}']],
  ]);
  scheme.set("system");
});

test("Given English, when the user turns the language, then the page shows Japanese and the server keeps it", async () => {
  restorePreferences({});
  flush();
  asked.length = 0;
  reply("PUT /api/preferences");
  const [inUse, turn] = useLanguage();
  turn();
  flush();
  await settle();
  expect([inUse(), asked.map((each) => each.body)]).toEqual(["ja", ['{"language":"ja"}']]);
  restorePreferences({});
});

test("Given the session's model, when the user turns the model and picks a width in the same moment, then both hold and the server keeps each in turn", async () => {
  restorePreferences({});
  flush();
  asked.length = 0;
  reply("PUT /api/preferences", "PUT /api/preferences");
  const [inUse, turn] = useModel();
  turn();
  keepWidthPx("lane", 300);
  flush();
  await settle();
  expect([inUse(), widthPxOf("lane"), asked.map((each) => each.body)]).toEqual([
    "opus",
    300,
    ['{"model":"opus"}', '{"model":"opus","lane":300}'],
  ]);
  restorePreferences({});
});

test("Given the workers' model the server kept, when the page takes it, then the page shows Haiku in use", () => {
  restorePreferences({ model: "haiku" });
  flush();
  const [inUse] = useModel();
  const shown = inUse();
  restorePreferences({});
  expect(shown).toBe("haiku");
});

test("Given no workers' model kept, when the page takes the preferences, then the page shows the session's model in use", () => {
  restorePreferences({});
  flush();
  const [inUse] = useModel();
  expect(inUse()).toBe("session");
});

test("Given each workers' model, when the next is asked, then Opus follows the session's, Sonnet Opus, Haiku Sonnet, and the session's Haiku", () => {
  expect([
    nextModel("session"),
    nextModel("opus"),
    nextModel("sonnet"),
    nextModel("haiku"),
  ]).toEqual(["opus", "sonnet", "haiku", "session"]);
});

test.each([
  ["the session's model", "opus", '{"language":"ja","model":"opus"}', { language: "ja" }],
  ["Haiku", "session", '{"language":"ja"}', { language: "ja", model: "haiku" }],
] as const)(
  "Given %s for the workers, when the user turns it, then the page shows %s and the server keeps %s",
  async (_name, next, body, kept) => {
    restorePreferences(kept);
    flush();
    asked.length = 0;
    reply("PUT /api/preferences");
    const [inUse, turn] = useModel();
    turn();
    flush();
    await settle();
    expect([inUse(), asked.map((each) => [each.path, each.body])]).toEqual([
      next,
      [["/api/preferences", body]],
    ]);
    restorePreferences({});
  },
);

test("Given no preference kept, when the page takes them, then the file list shows", () => {
  restorePreferences({});
  flush();
  const [isHidden] = useFilesHidden();
  expect(isHidden()).toBe(false);
});

test("Given a hidden file list the server kept, when the page takes the preferences, then the file list is hidden", () => {
  restorePreferences({ filesHidden: true });
  flush();
  const [isHidden] = useFilesHidden();
  expect(isHidden()).toBe(true);
});

test.each([
  ["shown", "hides", {}, true, '{"files":240,"filesHidden":true}'],
  ["hidden", "shows", { filesHidden: true }, false, '{"files":240,"filesHidden":false}'],
] as const)(
  "Given a %s file list of a kept width, when the user %s it, then the server keeps that beside the same width",
  async (_was, _act, kept, hidden, body) => {
    restorePreferences({ files: 240, ...kept });
    flush();
    asked.length = 0;
    reply("PUT /api/preferences");
    const [isHidden, turn] = useFilesHidden();
    turn();
    flush();
    await settle();
    expect([isHidden(), asked.map((each) => [each.path, each.body])]).toEqual([
      hidden,
      [["/api/preferences", body]],
    ]);
  },
);

test("Given a restored page, when the server refuses a preference, then the user is told why", async () => {
  restorePreferences({});
  flush();
  reply("PUT /api/view, refused");
  keepWidthPx("files", 100);
  await settle();
  expect((await notices()).at(-1)).toEqual({
    type: "error",
    title:
      'spot: the server returned 400: spot: a view\'s "seen" must be a list of the ids of messages',
  });
});

test("Given Haiku kept for the workers and no model for the translation, when the user turns the translation's model twice, then the page shows Sonnet, Haiku, and Sonnet again, and the server keeps each beside the workers' Haiku", async () => {
  restorePreferences({ model: "haiku" });
  flush();
  asked.length = 0;
  reply("PUT /api/preferences", "PUT /api/preferences");
  const [inUse, turn] = useTranslationModel();
  const shown = [[inUse(), nextTranslationModel(inUse())]];
  for (let time = 0; time < 2; time += 1) {
    turn();
    flush();
    shown.push([inUse(), nextTranslationModel(inUse())]);
  }
  await settle();
  expect([shown, asked.map((each) => each.body)]).toEqual([
    [
      ["sonnet", "haiku"],
      ["haiku", "sonnet"],
      ["sonnet", "haiku"],
    ],
    [
      '{"model":"haiku","translationModel":"haiku"}',
      '{"model":"haiku","translationModel":"sonnet"}',
    ],
  ]);
});
