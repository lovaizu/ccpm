// How a question looks that the page asks before an action it can't undo: a dialog over the dimmed
// page, the question as its title, a line on what agreeing does, and Cancel beside the answer that
// agrees, filled with the spot's pink, as UI SDK's alert dialog does.
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  createConfirm,
} from "@ui-sdk/solid/alert-dialog";
import { t } from "../i18n/language";
import { buttonClass } from "./Button";

/** A question: its `title`, a `description` of what agreeing does, and the agreeing answer. */
export type Question = { title: string; description: string; agree: string };

/** What asks a question of `Confirm`: called with a question, it resolves whether the user agreed. */
export type Asker = ReturnType<typeof createConfirm<Question>>;

/** Makes an `Asker` for a `Confirm`, once, as a component starts. */
export function createAsker(): Asker {
  return createConfirm<Question>();
}

/**
 * The dialog that shows each question that `asker` asks, one at a time, and resolves it true where
 * the user presses its agreeing answer, and false for Cancel or Escape.
 */
export default function Confirm(props: { asker: Asker }) {
  return (
    <AlertDialog controller={props.asker.controller}>
      <AlertDialogBackdrop />
      <AlertDialogContent<Question> class="rounded-panel font-sans text-body">
        {(state) => (
          <>
            <div class="flex flex-col gap-2">
              <AlertDialogTitle class="text-title font-semibold">
                {state.payload?.title}
              </AlertDialogTitle>
              <AlertDialogDescription class="text-ink-muted">
                {state.payload?.description}
              </AlertDialogDescription>
            </div>
            <div class="mt-4 flex justify-end gap-2">
              <AlertDialogClose class={buttonClass(false)}>{t("lane.cancel")}</AlertDialogClose>
              <AlertDialogClose class={buttonClass(true)} data-variant="solid" value="confirm">
                {state.payload?.agree}
              </AlertDialogClose>
            </div>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  );
}
