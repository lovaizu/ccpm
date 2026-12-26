// Where each part of the page sits, how wide each pane is, and whether the file list is hidden.
import {
  createEffect,
  createSignal,
  Match,
  onSettled,
  type ParentProps,
  Show,
  Switch,
  untrack,
} from "solid-js";
import { nextModel, type ModelName } from "../../../../plugins/spot/contract/models";
import { nextScheme, type Scheme } from "../../../../plugins/spot/contract/preferences";
import CopiedNotice from "../elements/CopiedNotice";
import IconButton from "../elements/IconButton";
import { Bot, Globe, Moon, Screen, Sun } from "../elements/Icons";
import { showError } from "../elements/notices";
import Segments from "../elements/Segments";
import About from "../features/about/About";
import { countsByPath, messagesOf, pathsWithUnseenMessage } from "../features/feedback/feedback";
import ContextUsed from "../features/session/ContextUsed";
import SessionBranch from "../features/session/SessionBranch";
import SessionLink from "../features/session/SessionLink";
import FileTree from "../features/tree/FileTree";
import { LANGUAGE_NAMES, nextLanguage, useWords, type Words } from "../i18n/words";
import { type FromApp, type Page, PageContext } from "../page/context";
import { makeCopied } from "../page/copied";
import { makeDrafts } from "../page/drafts";
import { makeReads } from "../page/reads";
import { makeView } from "../page/view";
import { makeTranslations } from "../translation/translations";
import FilesBeside from "./FilesBeside";

function modes(t: Words) {
  return [
    { value: "local", name: t("header.local") },
    { value: "pr", name: t("header.pr") },
  ] as const;
}

export function makePage(from: FromApp, t: Words): Page {
  const { client, preferences, changes } = from;
  const view = makeView(
    from.kept.view,
    (kept) => void client.keepView(kept).catch(showError),
    async (path) => (await client.tree()).includes(path),
  );
  const [filesPx, setFilesPx] = createSignal(from.kept.widthsPx.files);
  const [lanePx, setLanePx] = createSignal(from.kept.widthsPx.lane);
  const [filesHidden, setFilesHidden] = createSignal(from.kept.filesHidden);
  const drafts = makeDrafts();
  from.threads.hearGone((thread) => drafts.forget(thread));
  return {
    ...from,
    view,
    drafts,
    reads: makeReads(client, changes),
    copied: makeCopied(),
    translations: makeTranslations({
      ask: from.ask,
      language: preferences.language,
      model: preferences.translationModel,
      link: from.link,
      t,
    }),
    lane: {
      widthPx: lanePx,
      onWidthPx(px) {
        setLanePx(px);
        preferences.send({ lane: px });
      },
    },
    files: {
      widthPx: filesPx,
      onWidthPx(px) {
        setFilesPx(px);
        preferences.send({ files: px });
      },
    },
    filesHidden,
    turnFilesHidden() {
      const next = !untrack(filesHidden);
      setFilesHidden(next);
      preferences.send({ filesHidden: next });
    },
  };
}

// The messages that the threads hold, which the messages seen are cut to.
function messagesIn(from: FromApp): string[] {
  return untrack(() =>
    from.threads.all().flatMap((thread) => messagesOf(thread).map(({ id }) => id)),
  );
}

// Sends what Page holds of the user's choices as the link opens again, to a server that lacks each
// change made while it was down.
function keepAcrossLinks(page: Page): void {
  let wasLost = false;
  createEffect(
    () => page.link(),
    (link) => {
      if (link === "lost") wasLost = true;
      if (link !== "open" || !wasLost) return;
      wasLost = false;
      page.view.resend(messagesIn(page));
      const [files, lane] = untrack(() => [page.files.widthPx(), page.lane.widthPx()]);
      page.preferences.send({
        ...(files !== undefined && { files }),
        ...(lane !== undefined && { lane }),
        filesHidden: untrack(page.filesHidden),
      });
    },
  );
}

function Header(props: { page: Page }) {
  const t = useWords();
  const preferences = untrack(() => props.page.preferences);
  const view = untrack(() => props.page.view);
  const nameOf = (name: Scheme | ModelName) => t(`header.${name}`);
  const upkeep = async (command: "compact" | "clear") => {
    await props.page.ask({ command, params: {} });
  };
  return (
    <header class="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-rule bg-canvas px-4 py-2">
      <h1>
        <About version={props.page.version()} />
      </h1>
      <Segments
        label={t("header.mode")}
        options={modes(t)}
        value={view.mode()}
        onChoose={view.chooseMode}
      />
      <div class="flex min-w-0 flex-1">
        <SessionBranch session={props.page.session()} />
      </div>
      <SessionLink link={props.page.link()} />
      <ContextUsed session={props.page.session()} onUpkeep={upkeep} />
      <IconButton
        label={t(
          "header.model",
          nameOf(preferences.model()),
          nameOf(nextModel(preferences.model())),
        )}
        code={nameOf(preferences.model())}
        onClick={() => void preferences.turnModel()}
      >
        <Bot />
      </IconButton>
      {/* The two buttons of how the page shows, close together as one group. */}
      <div class="flex items-center gap-0.5">
        <IconButton
          label={t(
            "header.language",
            LANGUAGE_NAMES[preferences.language()],
            LANGUAGE_NAMES[nextLanguage(preferences.language())],
          )}
          code={t("header.languageCode")}
          onClick={preferences.turnLanguage}
        >
          <Globe />
        </IconButton>
        <IconButton
          label={t(
            "header.scheme",
            nameOf(preferences.schemeInUse()),
            nameOf(nextScheme(preferences.schemeInUse())),
          )}
          onClick={preferences.turnScheme}
        >
          <Switch>
            <Match when={preferences.schemeInUse() === "system"}>
              <Screen />
            </Match>
            <Match when={preferences.schemeInUse() === "light"}>
              <Sun />
            </Match>
            <Match when={preferences.schemeInUse() === "dark"}>
              <Moon />
            </Match>
          </Switch>
        </IconButton>
      </div>
    </header>
  );
}

// Made anew for each mode, so that its list loads as the first did, in place of the other mode's.
function Tree(props: { page: Page; onDiff: boolean }) {
  const view = untrack(() => props.page.view);
  const reads = untrack(() => props.page.reads);
  const paths = untrack(() => reads.paths(props.onDiff));
  const threads = () => props.page.threads.all();
  return (
    <FileTree
      paths={paths()}
      onDiff={props.onDiff}
      picked={view.picked()}
      onPick={view.pick}
      counts={countsByPath(threads(), props.onDiff)}
      unseen={pathsWithUnseenMessage(threads(), props.onDiff, view.isSeen)}
    />
  );
}

/** Makes Page's state from what App hands it, and gives it on to the routes. */
export default function SpotLayout(props: ParentProps<FromApp>) {
  const t = useWords();
  const page = untrack(() => makePage(props, t));
  onSettled(() => page.view.keepSeen(messagesIn(page)));
  keepAcrossLinks(page);
  return (
    <PageContext value={page}>
      <div class="grid h-full grid-rows-[auto_1fr]">
        <Header page={page} />
        <FilesBeside
          tree={
            <Show when={page.view.mode()} keyed>
              {(mode) => <Tree page={page} onDiff={mode === "pr"} />}
            </Show>
          }
          listOf={page.view.mode()}
          widthPx={page.files.widthPx()}
          onWidthPx={page.files.onWidthPx}
          isHidden={page.filesHidden()}
          onTurnHidden={page.turnFilesHidden}
        >
          {props.children}
        </FilesBeside>
        <CopiedNotice at={page.copied.at()} />
      </div>
    </PageContext>
  );
}
