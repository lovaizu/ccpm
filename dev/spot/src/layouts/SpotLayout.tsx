// Where each part of the page sits: the session in the header, the repository's files at the side,
// and the page the address names in the middle.
import Failure from "../elements/Failure";
import { Errored, Loading, onSettled, type ParentProps } from "solid-js";
import Notifications from "../elements/Notifications";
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
    <div class="grid h-full grid-cols-[16rem_1fr] grid-rows-[auto_1fr]">
      <header class="col-span-2 flex items-center justify-between border-b border-zinc-200 px-4 py-2 dark:border-zinc-800">
        <h1 class="font-semibold">spot</h1>
        <SessionStatus />
      </header>
      <nav class="overflow-auto border-r border-zinc-200 dark:border-zinc-800" aria-label="Files">
        <Errored fallback={(error) => <Failure error={error} />}>
          <Loading fallback={<p class="p-4 text-sm text-zinc-500">Loading the files</p>}>
            <FileTree picked={picked()} onPick={pick} />
          </Loading>
        </Errored>
      </nav>
      <main class="overflow-auto">{props.children}</main>
      <Notifications />
    </div>
  );
}
