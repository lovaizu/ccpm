// What App and Page make, anew for each case, so that a case renders a part of the page with what
// the page itself would hand it.
import { PAGE, TOKEN } from "./browser";
import { afterEach } from "bun:test";
import { createComponent, type JSX } from "@solidjs/web";
import { createSignal, untrack } from "solid-js";
import type { Language } from "../../../../../plugins/spot/contract/languages";
import type { Session } from "../../../../../plugins/spot/contract/session";
import type { View } from "../../../../../plugins/spot/contract/view";
import type { Preferences } from "../../../../../plugins/spot/contract/preferences";
import type { Thread } from "../../../../../plugins/spot/contract/thread";
import { makeClient } from "../../../src/api/client";
import { makeChanges } from "../../../src/app/changes";
import { makeCommands } from "../../../src/app/commands";
import { createPickedLanguage, makePreferences } from "../../../src/app/preferences";
import { makeThreads } from "../../../src/app/threads";
import { showError } from "../../../src/elements/notices";
import { type Feedback, threadsOn } from "../../../src/features/feedback/feedback";
import type { PickedFile } from "../../../src/features/sheet/PickedMarkdown";
import { makeWords, type Words } from "../../../src/i18n/words";
import { makePage } from "../../../src/layouts/SpotLayout";
import type { FileProse } from "../../../src/features/sheet/fileProse";
import { makeTranslations } from "../../../src/translation/translations";
import { type FromApp, type Page, PageContext } from "../../../src/page/context";

function make() {
  const picked = createPickedLanguage();
  const { language } = picked;
  const client = makeClient(TOKEN, makeWords(language));
  const commands = makeCommands(client);
  const threads = makeThreads(client, commands.ask);
  const preferences = makePreferences(client, showError, picked);
  const changes = makeChanges();
  const [link, setLink] = createSignal<"connecting" | "open" | "lost">("open");
  const [session, setSession] = createSignal<Session>({ isBusy: false });
  return {
    picked,
    language,
    client,
    commands,
    threads,
    preferences,
    changes,
    link,
    setLink,
    session,
    setSession,
  };
}

export let app = make();
let kept: View = { seen: [] };
let sent: View | undefined;
let made: Page | undefined;

afterEach(() => {
  app = make();
  kept = { seen: [] };
  sent = undefined;
  made = undefined;
  translating = undefined;
  // The address as the case found it, as a router leaves it named.
  history.replaceState(null, "", PAGE);
});

export const t: Words = makeWords(() => app.language());
export const setLanguage = (language: Language | undefined) => app.picked.pick(language);
export const open = () => app.commands.open();
export const settleResult = (id: string, result: unknown) => app.commands.settle(id, result);
export const takePart = (id: string, part: unknown) => app.commands.takePart(id, part);
export const markChanged = (path: string | undefined) => app.changes.tell(path);

export const setAll = (threads: Thread[]) => app.threads.setAll(threads);
export const put = (thread: Thread) => app.threads.put(thread);
export const restorePreferences = (preferences: Preferences) =>
  app.preferences.restore(preferences);

/** What a Feature is given of the threads, from the Page that shows. */
export function feedback(): Feedback {
  const page = shownPage();
  const { threads } = app;
  return {
    on: (path, onDiff) => threadsOn(threads.all(), path, onDiff),
    comment: threads.comment,
    reply: threads.reply,
    sendAgain: threads.sendAgain,
    permit: threads.permit,
    stop: threads.stop,
    resolve: async (ids) => void (await Promise.all(ids.map((id) => threads.resolve(id)))),
    isSeen: page.view.isSeen,
    see: page.view.see,
    draft: page.drafts.at,
    links: page.view.links,
    image: page.reads.image,
    actionOf: page.reads.actionOf,
    keysShown: page.reads.keysShown,
  };
}

/** What a picked view of a Markdown file is given, from the Page that shows. */
export function pickedFile(path: string): PickedFile {
  const page = shownPage();
  return {
    links: page.view.links,
    image: page.reads.image,
    heading: () => page.view.headingOn(path),
    onLanded: page.view.landed,
  };
}

let translating: ReturnType<typeof makeTranslations> | undefined;

/** The one Translate of the page, as Page makes it. */
export function translations(): ReturnType<typeof makeTranslations> {
  translating ??= makeTranslations({
    ask: app.commands.ask,
    language: app.language,
    model: app.preferences.translationModel,
    link: app.link,
    t,
  });
  return translating;
}

export const translationOfFile = (file: FileProse) => translations().file(file);

/** The link's end, as App tells it to each that waits on the server. */
export function loseLink(why: string): void {
  app.setLink("lost");
  app.commands.abandon(why);
  showError(new Error(why));
}

/** As the server's first `ready` gave the view, so before anything renders. */
export function restoreView(view: View): void {
  kept = view;
}

export const keptView = (): View => sent ?? kept;

/** The Page that shows, once a case has rendered one. */
export function shownPage(): Page {
  if (made === undefined) throw new Error("the case rendered no page");
  return made;
}

export function fromApp(): FromApp {
  const { client, commands, threads, preferences, changes, link, session } = app;
  return {
    client: {
      ...client,
      keepView(view) {
        sent = view;
        return client.keepView(view);
      },
    },
    ask: commands.ask,
    threads,
    preferences,
    changes,
    link,
    session,
    version: () => "0.0.0",
    kept: { view: kept, widthsPx: {}, filesHidden: false },
  };
}

/** `view` with a Page around it, made where it renders, as the address is the router's. */
export function WithPage(props: { view: () => JSX.Element }): JSX.Element {
  const page = untrack(() => makePage(fromApp(), t));
  made = page;
  return createComponent(PageContext, {
    value: page,
    get children() {
      return untrack(() => props.view());
    },
  });
}
