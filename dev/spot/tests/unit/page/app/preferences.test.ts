import { asked, notices, reply, settle } from "../browser";
import { afterEach, expect, test } from "bun:test";
import { flush } from "solid-js";
import { app, restorePreferences } from "../rig";

// So that each case starts from the system's scheme.
afterEach(() => {
  app.preferences.scheme.set("system");
  flush();
});

const bodies = () => asked.map((each) => each.body);

test("Given the preferences the server kept, when the page takes them, then it shows their scheme, language and models", () => {
  restorePreferences({ scheme: "dark", language: "ja", model: "haiku", translationModel: "haiku" });
  flush();
  const { preferences } = app;
  expect([
    preferences.schemeInUse(),
    preferences.language(),
    preferences.model(),
    preferences.translationModel(),
  ]).toEqual(["dark", "ja", "haiku", "haiku"]);
});

test("Given no preference kept, when the page takes them, then it keeps the system's scheme, the browser's language, the session's model and Sonnet", () => {
  restorePreferences({});
  flush();
  const { preferences } = app;
  expect([
    preferences.schemeInUse(),
    preferences.language(),
    preferences.model(),
    preferences.translationModel(),
  ]).toEqual(["system", "en", "session", "sonnet"]);
});

test("Given the system's scheme and English, when the user turns both, then the page shows Light and Japanese at once, and the server keeps each", async () => {
  const { preferences } = app;
  preferences.turnScheme();
  preferences.turnLanguage();
  flush();
  const shown = [preferences.schemeInUse(), preferences.language()];
  await settle();
  expect([shown, bodies()]).toEqual([
    ["light", "ja"],
    ['{"scheme":"light"}', '{"language":"ja"}'],
  ]);
});

test("Given English, when the user turns the language twice in one moment, then each turns from the one before, and the page sends the last", async () => {
  const { preferences } = app;
  preferences.turnLanguage();
  preferences.turnLanguage();
  preferences.resend();
  await settle();
  flush();
  expect([preferences.language(), bodies()]).toEqual([
    "en",
    ['{"language":"ja"}', '{"language":"en"}', '{"scheme":null,"language":"en"}'],
  ]);
});

test("Given the dark scheme, when the user turns it to the system's, then the server keeps no scheme", async () => {
  restorePreferences({ scheme: "dark" });
  flush();
  app.preferences.turnScheme();
  await settle();
  expect(bodies()).toEqual(['{"scheme":null}']);
});

test("Given the session's model, when the user turns it, then the page shows the next only once the server has answered", async () => {
  const { preferences } = app;
  const done = preferences.turnModel();
  flush();
  const before = preferences.model();
  await done;
  flush();
  expect([before, preferences.model(), bodies()]).toEqual([
    "session",
    "opus",
    ['{"model":"opus"}'],
  ]);
});

test("Given Haiku kept for the workers, when the user turns it, then the server keeps no model and the page shows the session's", async () => {
  restorePreferences({ model: "haiku" });
  await app.preferences.turnModel();
  flush();
  expect([app.preferences.model(), bodies()]).toEqual(["session", ['{"model":null}']]);
});

test("Given no model for the translation, when the user turns it twice in one moment, then each turns from what the server then holds", async () => {
  const { preferences } = app;
  void preferences.turnTranslationModel();
  await preferences.turnTranslationModel();
  flush();
  expect([preferences.translationModel(), bodies()]).toEqual([
    "sonnet",
    ['{"translationModel":"haiku"}', '{"translationModel":"sonnet"}'],
  ]);
});

test("Given a refusal of a model, when the user turns it, then the model shown stays and the user is told why", async () => {
  reply("PUT /api/view, refused");
  await app.preferences.turnModel();
  flush();
  expect([app.preferences.model(), (await notices()).at(-1)?.type]).toEqual(["session", "error"]);
});

test("Given a refusal of a preference, when the page sends it, then the user is told why", async () => {
  reply("PUT /api/view, refused");
  app.preferences.send({ files: 100 });
  await settle();
  expect((await notices()).at(-1)).toEqual({
    type: "error",
    title:
      'spot: the server returned 400: spot: a view\'s "seen" must be a list of the ids of messages',
  });
});

test("Given the dark scheme and Japanese picked, when the page sends what it holds, then the server is told both", async () => {
  restorePreferences({ scheme: "dark", language: "ja" });
  flush();
  app.preferences.resend();
  await settle();
  expect(bodies()).toEqual(['{"scheme":"dark","language":"ja"}']);
});

test("Given no language picked and the system's scheme, when the page sends what it holds, then the server is told to keep no scheme, and no language", async () => {
  app.preferences.resend();
  await settle();
  expect(bodies()).toEqual(['{"scheme":null}']);
});

test("Given models that the server now keeps, when the page takes the models alone, then they show and its language stays", () => {
  restorePreferences({ language: "ja" });
  app.preferences.restoreModels({ language: "en", model: "haiku" });
  flush();
  expect([app.preferences.language(), app.preferences.model()]).toEqual(["ja", "haiku"]);
});
