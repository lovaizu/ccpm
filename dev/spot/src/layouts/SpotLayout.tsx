// Where each part of the page sits: the session and the switch between light and dark in the header,
// the repository's files at the side, and the page the address names in the rest, with a border
// between them that the user drags.
import { Preferences, usePreference } from "@ui-sdk/solid/preferences";
import { Errored, Loading, onSettled, type ParentProps } from "solid-js";
import Choice from "../elements/Choice";
import Failure from "../elements/Failure";
import Hint from "../elements/Hint";
import Notifications from "../elements/Notifications";
import { Pane, PaneBorder, Panes } from "../elements/Panes";
import FileTree from "../features/file/FileTree";
import SessionStatus from "../features/session/SessionStatus";
import { readKeys } from "../state/keys";
import { usePicked } from "../state/picked";
import { scheme } from "../state/scheme";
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
 * scheme that the page shows, the system's until the user picks one.
 */
export default function SpotLayout(props: ParentProps) {
  const [picked, pick] = usePicked();
  const state = usePreference(scheme);
  // The scheme that the page shows, or undefined before the browser tells the system's.
  const shown = () => {
    const now = state().resolved;
    return now === "unknown" ? undefined : now;
  };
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
            value={shown()}
            onChoose={(value) => scheme.set(value)}
          />
        </header>
        <div class="min-h-0">
          <Panes>
            <Pane size="16rem" min="10rem" max="50%">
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
