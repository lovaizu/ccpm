// How a question looks that the page asks before an action it can't undo, as UI SDK's alert dialog
// does.
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogTitle,
  createConfirm,
} from "@ui-sdk/solid/alert-dialog";
import { useWords } from "../i18n/words";
import { buttonClass } from "./Button";

export type Question = { title: string; agree: string };

export type Asker = ReturnType<typeof createConfirm<Question>>;

/** Called once, as a component starts. */
export function createAsker(): Asker {
  return createConfirm<Question>();
}

export default function Confirm(props: { asker: Asker }) {
  const t = useWords();
  return (
    <AlertDialog controller={props.asker.controller}>
      <AlertDialogBackdrop />
      <AlertDialogContent<Question> class="rounded-panel font-sans text-body">
        {(state) => (
          <>
            <AlertDialogTitle class="text-title font-semibold">
              {state.payload?.title}
            </AlertDialogTitle>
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
