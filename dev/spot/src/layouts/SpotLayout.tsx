// Where each part of the page sits: in the header, the session's branch and pull request, its
// context used with Compact and Clear, its link while it isn't up, and the button of the scheme; the
// repository's files at the side, at the width the user picked; and the page the address names in
// the rest, with a border between them that the user drags.
import { Preferences } from "@ui-sdk/solid/preferences";
import { Errored, Loading, Match, onSettled, type ParentProps, Switch } from "solid-js";
import Failure from "../elements/Failure";
import Hint from "../elements/Hint";
import IconButton from "../elements/IconButton";
import { Moon, Screen, Sun } from "../elements/Icons";
import Notifications from "../elements/Notifications";
import { Pane, PaneBorder, Panes } from "../elements/Panes";
import FileTree from "../features/file/FileTree";
import SessionBranch from "../features/session/SessionBranch";
import SessionStatus from "../features/session/SessionStatus";
import SessionUpkeep from "../features/session/SessionUpkeep";
import { readKeys } from "../state/keys";
import { useKeptPick, usePicked } from "../state/picked";
import {
  keepWidth,
  nextScheme,
  scheme,
  type SchemeName,
  useScheme,
  widthOf,
} from "../state/preferences";
import { connect } from "../state/session";

// Each scheme as the header's button names it.
const NAMES: Readonly<Record<SchemeName, string>> = {
  system: "System",
  light: "Light",
  dark: "Dark",
};

/**
 * Lays the page out around `children`, the page the address names, links it to the session, and
 * reads the keys of its Claude Code for the comment form. The button of the scheme in the header
 * shows the scheme in use, a screen for System, a sun for Light, and a moon for Dark, and turns the
 * page to the next of them. An address that names no file shows the file that the user picked last.
 */
export default function SpotLayout(props: ParentProps) {
  const [picked, pick] = usePicked();
  const [inUse, turnScheme] = useScheme();
  useKeptPick();
  onSettled(() => {
    const disconnect = connect();
    void readKeys();
    return disconnect;
  });
  return (
    <Preferences preferences={[scheme]}>
      <div class="grid h-full grid-rows-[auto_1fr]">
        <header class="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-rule bg-canvas px-4 py-2">
          <h1 class="flex items-center gap-2 text-title font-semibold">
            <span class="size-2.5 rounded-full bg-ink" aria-hidden="true" />
            spot
          </h1>
          <div class="flex min-w-0 flex-1">
            <SessionBranch />
          </div>
          <SessionStatus />
          <SessionUpkeep />
          <IconButton
            label={`Scheme: ${NAMES[inUse()]}, press for ${NAMES[nextScheme(inUse())]}`}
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
        </header>
        {/* No wider or taller than the page, so a long line in a pane, such as of code in an
            answer, scrolls in that pane in place of widening the page. */}
        <div class="min-h-0 min-w-0">
          <Panes
            widths={{ files: widthOf("files") }}
            onWidth={(_, width) => keepWidth("files", width)}
          >
            <Pane id="files" size="16rem" min="10rem" max="50%">
              <nav aria-label="Files">
                <Errored fallback={(error) => <Failure error={error} />}>
                  <Loading fallback={<Hint>Loading the files</Hint>}>
                    <FileTree picked={picked()} onPick={pick} />
                  </Loading>
                </Errored>
              </nav>
            </Pane>
            <PaneBorder label="Resize the files" />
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
