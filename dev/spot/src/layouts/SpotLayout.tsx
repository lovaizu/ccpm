// Where each part of the page sits: the session and the switch between light and dark in the header,
// the repository's files at the side, at the width the user picked, and the page the address names
// in the rest, with a border between them that the user drags.
import { Preferences } from "@ui-sdk/solid/preferences";
import { Errored, Loading, onSettled, type ParentProps } from "solid-js";
import Choice from "../elements/Choice";
import Failure from "../elements/Failure";
import Hint from "../elements/Hint";
import Notifications from "../elements/Notifications";
import { Pane, PaneBorder, Panes } from "../elements/Panes";
import FileTree from "../features/file/FileTree";
import SessionStatus from "../features/session/SessionStatus";
import { readKeys } from "../state/keys";
import { useKeptPick, usePicked } from "../state/picked";
import { keepWidth, scheme, useScheme, widthOf } from "../state/preferences";
import { connect } from "../state/session";

// The schemes that the switch in the header offers, as the page has a light and a dark value of
// each color.
const SCHEMES = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
] as const;

/**
 * Lays the page out around `children`, the page the address names, links it to the session, and
 * reads the keys of its Claude Code for the comment form. The switch in the header shows the
 * scheme that the page shows, the system's until the user picks one. An address that names no file
 * shows the file that the user picked last.
 */
export default function SpotLayout(props: ParentProps) {
  const [picked, pick] = usePicked();
  const [shownScheme, pickScheme] = useScheme();
  useKeptPick();
  onSettled(() => {
    const disconnect = connect();
    void readKeys();
    return disconnect;
  });
  return (
    <Preferences preferences={[scheme]}>
      <div class="grid h-full grid-rows-[auto_1fr]">
        <header class="flex items-center gap-4 border-b border-rule px-4 py-2">
          <h1 class="flex flex-1 items-center gap-2 text-title font-black tracking-tight">
            <span class="size-3.5 rounded-full bg-spot" aria-hidden="true" />
            spot
          </h1>
          <SessionStatus />
          <Choice
            label="Color scheme"
            options={SCHEMES}
            value={shownScheme()}
            onChoose={pickScheme}
          />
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
