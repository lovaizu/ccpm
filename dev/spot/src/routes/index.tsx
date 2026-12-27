// What is asked for as a file or a diff opens, and what a comment carries of its place.
import { Show, untrack } from "solid-js";
import type { LineRange } from "../../../../plugins/spot/contract/thread";
import type { Open } from "../../../../plugins/spot/contract/view";
import { useWords } from "../i18n/words";
import DiffView from "../features/diff/DiffView";
import { type Feedback, threadsOn } from "../features/feedback/feedback";
import FileView from "../features/file/FileView";
import { cut, LINES_AROUND } from "../features/sheet/linesSeen";
import type { OpenFile } from "../features/sheet/open";
import { newLinesOf } from "../features/sheet/patch";
import { NoFile } from "../features/sheet/Sheet";
import { type Page, usePage } from "../page/context";

/** No fix moves the lines of a diff's old side, as they count in the version it starts from. */
function withSeen(range: LineRange, sourceLines: string[]): LineRange {
  if (range.side === "old") return range;
  const isNear = (line: number) =>
    [range.start, range.end].some((edge) => Math.abs(line - edge) <= LINES_AROUND);
  const seen = sourceLines.flatMap((line, index) =>
    isNear(index + 1) ? [`${index + 1}\t${cut(line)}`] : [],
  );
  return { ...range, seen: seen.join("\n") };
}

function feedbackOf(page: Page, stay: (failed: number, all: number, why: string) => string) {
  const { threads, view, reads, drafts } = page;
  const feedback: Feedback = {
    on: (path, onDiff) => threadsOn(threads.all(), path, onDiff),
    comment: threads.comment,
    reply: threads.reply,
    sendAgain: threads.sendAgain,
    permit: threads.permit,
    stop: threads.stop,
    async resolve(ids) {
      const results = await Promise.allSettled(ids.map((id) => threads.resolve(id)));
      const failed = results.filter((result) => result.status === "rejected");
      const first = failed[0];
      if (first === undefined) return;
      /* istanbul ignore if -- resolve() throws Error alone */
      if (!(first.reason instanceof Error)) throw first.reason;
      if (ids.length === 1) throw first.reason;
      throw new Error(stay(failed.length, ids.length, first.reason.message));
    },
    isSeen: view.isSeen,
    see: view.see,
    draft: drafts.at,
    links: view.links,
    image: reads.image,
    actionOf: reads.actionOf,
    keysShown: reads.keysShown,
  };
  return feedback;
}

// `linesShown` gives the lines of the file that the view shows, as they are when a form opens.
function openFileOf(page: Page, path: string, linesShown: () => string[]): OpenFile {
  const { view, preferences, translations } = page;
  // Caught as the form opens, as an earlier comment's fix may change the file while it stays open.
  const onCard = (card: Open | undefined) =>
    view.setCard(
      card?.kind === "form" && card.range !== undefined
        ? { ...card, range: withSeen(card.range, linesShown()) }
        : card,
    );
  return {
    path,
    onClose: view.close,
    rendered: view.rendered,
    onRendered: view.setRendered,
    translated: view.translated,
    onTranslated(on) {
      if (on) translations.askAgain(path);
      view.setTranslated(on);
    },
    model: preferences.translationModel,
    onModel: preferences.turnTranslationModel,
    translate: translations,
    card: view.card,
    onCard,
    lane: page.lane,
    filesHidden: page.filesHidden,
    links: view.links,
    image: page.reads.image,
    heading: () => view.headingOn(path),
    onLanded: view.landed,
    language: preferences.language,
    scheme: preferences.schemeInUse,
    onCopy: (text, at) => void page.copied.copy(text, at),
  };
}

function File(props: { page: Page; path: string; feedback: Feedback }) {
  const [page, path] = untrack(() => [props.page, props.path] as const);
  const lines = page.reads.lines(() => path);
  const file = openFileOf(page, path, lines);
  return (
    <FileView
      file={file}
      feedback={props.feedback}
      lines={lines}
      htmlAddress={page.reads.htmlAddress}
      hearChanges={page.changes.hear}
    />
  );
}

function Diff(props: { page: Page; path: string; feedback: Feedback }) {
  const [page, path] = untrack(() => [props.page, props.path] as const);
  const diff = page.reads.diff(() => path);
  const file = openFileOf(page, path, () => newLinesOf(diff()));
  return <DiffView file={file} feedback={props.feedback} diff={diff} />;
}

export default function FilePage() {
  const page = usePage();
  const t = useWords();
  const feedback = feedbackOf(page, (failed, all, why) => t("notice.stay", failed, all, why));
  return (
    <Show
      when={page.view.picked()}
      keyed
      fallback={
        <NoFile
          feedback={feedback}
          card={page.view.card}
          onCard={page.view.setCard}
          lane={page.lane}
          filesHidden={page.filesHidden}
        />
      }
    >
      {(path) => (
        <Show
          when={page.view.mode() === "pr"}
          fallback={<File page={page} path={path} feedback={feedback} />}
        >
          <Diff page={page} path={path} feedback={feedback} />
        </Show>
      )}
    </Show>
  );
}
