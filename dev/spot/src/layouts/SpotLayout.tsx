// Where each part of the page sits.
import { Preferences } from "@ui-sdk/solid/preferences";
import {
  createMemo,
  Errored,
  Loading,
  Match,
  onSettled,
  type ParentProps,
  Show,
  Switch,
} from "solid-js";
import CopiedNotice from "../elements/CopiedNotice";
import Failure from "../elements/Failure";
import Hint from "../elements/Hint";
import IconButton from "../elements/IconButton";
import { Bot, Globe, LeftPane, LeftPaneHidden, Moon, Screen, Sun } from "../elements/Icons";
import Notifications from "../elements/Notifications";
import { Pane, PaneBorder, Panes } from "../elements/Panes";
import { FILES_REM } from "../elements/paneWidths";
import Segments from "../elements/Segments";
import About from "../features/about/About";
import FileTree from "../features/tree/FileTree";
import ContextUsed from "../features/session/ContextUsed";
import SessionBranch from "../features/session/SessionBranch";
import SessionLink from "../features/session/SessionLink";
import { LANGUAGE_NAMES, nextLanguage, t } from "../i18n/language";
import { copiedAt } from "../state/copied";
import { pathsOfFiles } from "../state/files";
import { readKeys } from "../state/keys";
import { useKeptMode, useMode } from "../state/mode";
import { useKeptPick, usePicked } from "../state/picked";
import {
  keepWidthPx,
  type ModelName,
  nextModel,
  nextScheme,
  scheme,
  type SchemeName,
  useFilesHidden,
  useLanguage,
  useModel,
  useScheme,
  widthPxOf,
} from "../state/preferences";
import { pullRequest } from "../state/pullRequest";
import { connect } from "../state/session";

function modes() {
  return [
    { value: "local", name: t("header.local") },
    { value: "pr", name: t("header.pr") },
  ] as const;
}

function nameOf(name: SchemeName | ModelName): string {
  return t(`header.${name}`);
}

export default function SpotLayout(props: ParentProps) {
  const [picked, pick] = usePicked();
  const [mode, chooseMode] = useMode();
  const paths = createMemo(() => (mode() === "pr" ? pullRequest().paths : pathsOfFiles()));
  const [inUse, turnScheme] = useScheme();
  const [language, turnLanguage] = useLanguage();
  const [model, turnModel] = useModel();
  const [isFilesHidden, turnFilesHidden] = useFilesHidden();
  useKeptPick();
  useKeptMode();
  onSettled(() => {
    const disconnect = connect();
    void readKeys();
    return disconnect;
  });
  return (
    <Preferences preferences={[scheme]}>
      <div class="grid h-full grid-rows-[auto_1fr]">
        <header class="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-rule bg-canvas px-4 py-2">
          <IconButton
            label={isFilesHidden() ? t("files.show") : t("files.hide")}
            onClick={turnFilesHidden}
          >
            <Show when={isFilesHidden()} fallback={<LeftPane />}>
              <LeftPaneHidden />
            </Show>
          </IconButton>
          <h1>
            <About />
          </h1>
          <Segments
            label={t("header.mode")}
            options={modes()}
            value={mode()}
            onChoose={chooseMode}
          />
          <div class="flex min-w-0 flex-1">
            <SessionBranch />
          </div>
          <SessionLink />
          <ContextUsed />
          <IconButton
            label={t("header.model", nameOf(model()), nameOf(nextModel(model())))}
            code={nameOf(model())}
            onClick={turnModel}
          >
            <Bot />
          </IconButton>
          {/* The two buttons of how the page shows, close together as one group. */}
          <div class="flex items-center gap-0.5">
            <IconButton
              label={t(
                "header.language",
                LANGUAGE_NAMES[language()],
                LANGUAGE_NAMES[nextLanguage(language())],
              )}
              code={t("header.languageCode")}
              onClick={turnLanguage}
            >
              <Globe />
            </IconButton>
            <IconButton
              label={t("header.scheme", nameOf(inUse()), nameOf(nextScheme(inUse())))}
              onClick={turnScheme}
            >
              <Switch>
                <Match when={inUse() === "system"}>
                  <Screen />
                </Match>
                <Match when={inUse() === "light"}>
                  <Sun />
                </Match>
                <Match when={inUse() === "dark"}>
                  <Moon />
                </Match>
              </Switch>
            </IconButton>
          </div>
        </header>
        {/* No wider or taller than the page, so a long line in a pane, such as of code in an
            answer, scrolls in that pane in place of widening the page. */}
        <div class="min-h-0 min-w-0">
          <Panes
            widthsPx={{ files: widthPxOf("files") }}
            hidden={{ files: isFilesHidden() }}
            onWidthPx={(_, widthPx) => keepWidthPx("files", widthPx)}
          >
            <Pane
              id="files"
              size={`${FILES_REM}rem`}
              min="10rem"
              max="50%"
              hidden={isFilesHidden()}
            >
              <nav class="h-full" aria-label={t("files.label")}>
                <Errored fallback={(error) => <Failure error={error} />}>
                  <Loading fallback={<Hint>{t("files.loading")}</Hint>}>
                    <FileTree
                      paths={paths()}
                      onDiff={mode() === "pr"}
                      picked={picked()}
                      onPick={pick}
                    />
                  </Loading>
                </Errored>
              </nav>
            </Pane>
            <PaneBorder label={t("files.resize")} hidden={isFilesHidden()} />
            <Pane class="bg-sheet">
              <main class="h-full">{props.children}</main>
            </Pane>
          </Panes>
        </div>
        <Notifications />
        <CopiedNotice at={copiedAt()} />
      </div>
    </Preferences>
  );
}
