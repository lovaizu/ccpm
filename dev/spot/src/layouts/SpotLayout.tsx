// Where each part of the page sits: the session in the header, the repository's files at the side,
// and the page the address names in the rest, with a border between them that the user drags.
import { Errored, Loading, onSettled, type ParentProps } from "solid-js";
import Failure from "../elements/Failure";
import Hint from "../elements/Hint";
import Notifications from "../elements/Notifications";
import { Pane, PaneBorder, Panes } from "../elements/Panes";
import FileTree from "../features/file/FileTree";
import SessionStatus from "../features/session/SessionStatus";
import { readKeys } from "../state/keys";
import { usePicked } from "../state/picked";
import { connect } from "../state/session";

/**
 * Lays the page out around `children`, the page the address names, links it to the session, and
 * reads the keys of its Claude Code for the comment form.
 */
export default function SpotLayout(props: ParentProps) {
  const [picked, pick] = usePicked();
  onSettled(() => {
    const disconnect = connect();
    void readKeys();
    return disconnect;
  });
  return (
    <div class="grid h-full grid-rows-[auto_1fr]">
      <header class="flex items-center justify-between border-b border-rule px-4 py-2">
        <h1 class="text-title font-semibold">spot</h1>
        <SessionStatus />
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
  );
}
