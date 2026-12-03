// Where each part of the page sits: in the header, spot's name, which opens its About, the
// session's branch and pull request, its context used with Compact and Clear, its link while it
// isn't up, and the buttons of the language and of the scheme; the repository's files at the side, at the width the user picked; and the page
// the address names in the rest, with a border between them that the user drags.
import { Preferences } from "@ui-sdk/solid/preferences";
import { Errored, Loading, Match, onSettled, type ParentProps, Switch } from "solid-js";
import Failure from "../elements/Failure";
import Hint from "../elements/Hint";
import IconButton from "../elements/IconButton";
import { Globe, Moon, Screen, Sun } from "../elements/Icons";
import Notifications from "../elements/Notifications";
import { Pane, PaneBorder, Panes } from "../elements/Panes";
import About from "../features/about/About";
import FileTree from "../features/file/FileTree";
import ContextUsed from "../features/session/ContextUsed";
import SessionBranch from "../features/session/SessionBranch";
import SessionLink from "../features/session/SessionLink";
import { LANGUAGE_NAMES, nextLanguage, t } from "../i18n/language";
import { readKeys } from "../state/keys";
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
import { connect } from "../state/session";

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
 * turns the page to the next of them. An address that names no file shows the file that the user
 * picked last.
 */
export default function SpotLayout(props: ParentProps) {
  const [picked, pick] = usePicked();
  const [inUse, turnScheme] = useScheme();
  const [language, turnLanguage] = useLanguage();
  useKeptPick();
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
                    <FileTree picked={picked()} onPick={pick} />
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
