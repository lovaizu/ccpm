// What is the same whatever the page shows, and when Page may start.
import { Preferences } from "@ui-sdk/solid/preferences";
import { createEffect, createSignal, Loading, onSettled, Show } from "solid-js";
import { tokenIn } from "../../../plugins/spot/contract/address";
import type { Session } from "../../../plugins/spot/contract/session";
import { makeClient } from "./api/client";
import { makeChanges } from "./app/changes";
import { makeCommands } from "./app/commands";
import { followServer, type Holders } from "./app/link";
import { createPickedLanguage, makePreferences } from "./app/preferences";
import { makeThreads } from "./app/threads";
import Notifications from "./elements/Notifications";
import { showError } from "./elements/notices";
import PaneHeader from "./elements/PaneHeader";
import SessionLink from "./features/session/SessionLink";
import { LanguageContext, makeWords } from "./i18n/words";
import SpotLayout from "./layouts/SpotLayout";
import type { FromApp } from "./page/context";
import { Router } from "./router";
import "./App.css";

export default function App() {
  // The words come first, as the client's words follow the language.
  const picked = createPickedLanguage();
  const t = makeWords(picked.language);
  // None in the prerender, which has no address.
  const token = typeof location === "undefined" ? undefined : tokenIn(location.hash);
  const client = makeClient(token ?? "", t);
  const commands = makeCommands(client);
  const threads = makeThreads(client, commands.ask);
  const preferences = makePreferences(client, showError, picked);
  const changes = makeChanges();
  const [session, setSession] = createSignal<Session>({ isBusy: false });
  const [version, setVersion] = createSignal("");
  const [fromApp, setFromApp] = createSignal<FromApp | undefined>(undefined);
  let isMade = false;
  const holders: Holders = {
    ready(ready) {
      threads.setAll(ready.threads);
      setSession(ready.session);
      setVersion(ready.version);
      // The server's record of what the user decides lacks each change made while the link was
      // down, so the page takes it as it first links alone, and sends its own after.
      if (!isMade) {
        isMade = true;
        preferences.restore(ready.preferences);
        const { files, lane, filesHidden } = ready.preferences;
        setFromApp({
          client,
          ask: commands.ask,
          threads,
          preferences,
          changes,
          link: link.state,
          session,
          version,
          kept: {
            view: ready.view,
            widthsPx: {
              ...(files !== undefined && { files }),
              ...(lane !== undefined && { lane }),
            },
            filesHidden: filesHidden === true,
          },
        });
      } else {
        preferences.restoreModels(ready.preferences);
        preferences.resend();
        changes.tell(undefined);
      }
      commands.open();
    },
    session: (told) => setSession(told),
    thread: (thread) => threads.put(thread),
    resolved: ({ id }) => threads.drop(id),
    part: ({ id, part }) => commands.takePart(id, part),
    result: ({ id, result }) => commands.settle(id, result),
    changed: ({ path }) => changes.tell(path),
  };
  const link = followServer(client, holders, t);
  onSettled(() =>
    link.start((why) => {
      commands.abandon(why);
      showError(new Error(why));
    }),
  );
  // The document names its language, so that a screen reader reads it, and the browser sets its
  // text, in that language's voice and faces.
  createEffect(preferences.language, (language) => {
    document.documentElement.lang = language;
  });
  return (
    <LanguageContext value={preferences.language}>
      <Preferences preferences={[preferences.scheme]}>
        <Show
          when={fromApp()}
          keyed
          fallback={
            <header class="flex items-center gap-3 border-b border-rule bg-canvas px-4 py-2">
              <h1 class="flex-1 text-title font-semibold">spot</h1>
              <SessionLink link={link.state()} />
            </header>
          }
        >
          {(from) => (
            <Router>
              {(props) => (
                <SpotLayout {...from}>
                  <Loading fallback={<PaneHeader />}>{props.children}</Loading>
                </SpotLayout>
              )}
            </Router>
          )}
        </Show>
        <Notifications />
      </Preferences>
    </LanguageContext>
  );
}
