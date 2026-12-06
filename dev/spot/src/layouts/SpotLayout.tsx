// Where each part of the page sits: in the header, spot's name, which opens its About, the switch
// between Local and PR, the session's branch and pull request, its context used with Compact and
// Clear, its link while it isn't up, and the buttons of the language and of the scheme; at the side,
// at the width the user picked, the repository's files, or in PR mode those that its pull request
// changes; and the page the address names in the rest, with a border between them that the user
// drags.
import { Preferences } from "@ui-sdk/solid/preferences";
import { createMemo, Errored, Loading, Match, onSettled, type ParentProps, Switch } from "solid-js";
import Failure from "../elements/Failure";
import Hint from "../elements/Hint";
import IconButton from "../elements/IconButton";
import { Globe, Moon, Screen, Sun } from "../elements/Icons";
import Notifications from "../elements/Notifications";
import { Pane, PaneBorder, Panes } from "../elements/Panes";
import Segments from "../elements/Segments";
import About from "../features/about/About";
import FileTree from "../features/file/FileTree";
import ContextUsed from "../features/session/ContextUsed";
import SessionBranch from "../features/session/SessionBranch";
import SessionLink from "../features/session/SessionLink";
import { LANGUAGE_NAMES, nextLanguage, t } from "../i18n/language";
import { pathsOfFiles } from "../state/files";
import { readKeys } from "../state/keys";
import { useKeptMode, useMode } from "../state/mode";
import { useKeptPick, usePicked } from "../state/picked";
import {
  keepWidth,
  nextScheme,
  scheme,
  type SchemeName,
  useLanguage,
  useScheme,
  widthOf,
} from "../state/preferences";
import { pullRequest } from "../state/pullRequest";
import { connect } from "../state/session";

// The two modes, as the switch in the header names them, in the language in use.
function modes() {
  return [
    { value: "local", name: t("header.local") },
    { value: "pr", name: t("header.pr") },
  ] as const;
}

// Each scheme as the header's button names it, in the language in use.
function nameOfScheme(name: SchemeName): string {
  return t(`header.${name}`);
}

/**
 * Lays the page out around `children`, the page the address names, links it to the session, and
 * reads the keys of its Claude Code for the comment form. The button of the language in the header,
 * a globe, shows beside it the short code of the language in use, EN or JP, names that language
 * and the next, each in itself, and turns the page's words to the next. The button of the scheme
 * beside it shows the scheme in use, a screen for System, a sun for Light, and a moon for Dark, and
 * turns the page to the next of them. The switch beside spot's name shows the files of the
 * repository as they stand, Local, or those that the branch's pull request changes, PR, asked again
 * on each change that the server tells. An address that names no file shows the file that the user
 * picked last, and the page opens in the mode that the user left.
 */
export default function SpotLayout(props: ParentProps) {
  const [picked, pick] = usePicked();
  const [mode, chooseMode] = useMode();
  const paths = createMemo(async () =>
    mode() === "pr" ? (await pullRequest()).paths : pathsOfFiles(),
  );
  const [inUse, turnScheme] = useScheme();
  const [language, turnLanguage] = useLanguage();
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
              label={t("header.scheme", nameOfScheme(inUse()), nameOfScheme(nextScheme(inUse())))}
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
            widths={{ files: widthOf("files") }}
            onWidth={(_, width) => keepWidth("files", width)}
          >
            <Pane id="files" size="16rem" min="10rem" max="50%">
              <nav aria-label={t("files.label")}>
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
            <PaneBorder label={t("files.resize")} />
            <Pane class="bg-sheet">
              <main class="h-full">{props.children}</main>
            </Pane>
          </Panes>
        </div>
        <Notifications />
      </div>
    </Preferences>
  );
}
