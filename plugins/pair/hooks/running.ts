// What runs while pair's conversation is up: the loops and the timers, started and stopped together.
import { lookAtAgent } from "./agent-end";
import { linesOf, writeBand } from "./band";
import { markUp } from "./conversation";
import type { Ended, Feeding } from "./feed";
import { feeding } from "./feed";
import type { Handover } from "./handover";
import { handoverOf } from "./handover";
import type { Hold } from "./hold";
import { holdOf } from "./hold";
import type { Engine } from "./kinds";
import { noticeOf } from "./kinds";
import type { Points } from "./point";
import { pointsOf } from "./point";
import type { Scripts } from "./scripts";
import { scriptsOf } from "./scripts";
import { registerTools } from "./tools";
import { wordsOf } from "./words";

// An idle conversation shows a point at most this long after it comes, as the user answers at the pace of reading; a turn that runs shows none, and its end polls.
export const POINT_POLL_MS = 2000;
// How late a notice reaches the notice agent after its turn has ended, or the end is met: a notice
// that needs nothing waits no longer than this, and each look runs a script, only while one is held or sent.
export const AGENT_LOOK_MS = 1000;
// How stale a piece's line may be: a stage lasts minutes, and each look runs a script.
export const BAND_MS = 5000;
// How soon a CI watch takes in a repository of a piece that started: within the minutes that the
// watch itself takes to find a failure.
export const WATCH_REPOSITORIES_MS = 60_000;

export type Parts = {
  scripts: Scripts;
  handover: Handover;
  hold: Hold;
  points: Points;
  refreshBand: () => Promise<void>;
};

export type Running = {
  isUp: boolean;
  parts: Parts | undefined;
  stops: (() => void)[];
};

export function newRunning(): Running {
  return { isUp: false, parts: undefined, stops: [] };
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export async function start($: Engine, running: Running): Promise<void> {
  if (running.isUp) return;
  running.isUp = true;
  try {
    await begin($, running);
  } catch (error) {
    // A start that fails partway must leave nothing that stops the next /pair:up from starting whole.
    stopTimers(running);
    running.parts = undefined;
    running.isUp = false;
    throw error;
  }
}

function stopTimers(running: Running): void {
  for (const stop of running.stops) stop();
  running.stops = [];
}

async function begin($: Engine, running: Running): Promise<void> {
  await registerTools($);
  const scripts = scriptsOf($);
  const handover = handoverOf(scripts);
  async function refreshBand(): Promise<void> {
    await writeBand(
      $,
      linesOf(await scripts.glance(), await scripts.openPoint(), await wordsOf($)),
    );
  }
  const made = {
    scripts,
    handover,
    hold: holdOf($, scripts),
    points: pointsOf($, scripts),
    refreshBand,
  };
  running.parts = made;
  await scripts.reopen();

  const said = new Set<string>();
  // A failure of a timer's look is said once for each text, as the next look would say it again.
  async function guarded(look: () => Promise<unknown>): Promise<void> {
    try {
      await look();
    } catch (error) {
      const text = messageOf(error);
      if (said.has(text)) return;
      said.add(text);
      await scripts.raiseTrouble(text).catch(() => undefined);
    }
  }

  async function onNotice(line: string): Promise<void> {
    const read = noticeOf(line);
    if (!read.isRead) {
      await scripts.raiseTrouble((await wordsOf($)).notANotice(read.line));
      return;
    }
    handover.give(read.value);
    await guarded(() => lookAtAgent($, handover, scripts));
  }

  async function lookWhileBusy(): Promise<void> {
    if (handover.isBusy()) await lookAtAgent($, handover, scripts);
  }

  async function pollPoints(again: boolean): Promise<void> {
    if ((await made.points.poll(again)) !== undefined) await refreshBand();
  }

  const trouble = (which: "wait" | "watch") => async (ended: Ended) =>
    scripts.raiseTrouble((await wordsOf($)).ended(which, ended.code, ended.said));

  running.stops = [];
  const track = (feed: Feeding): Feeding => {
    running.stops.push(feed.stop);
    return feed;
  };
  track(feeding($, { command: scripts.wait, onLine: onNotice, onTrouble: trouble("wait") }));

  // The user names their private repository in the orchestrator's first steps, after this start, so a
  // look that finds none yet waits for the next look.
  let watched = (await scripts.repositories()) ?? [];
  let watch: Feeding | undefined;
  function watchFeed(): Feeding {
    return track(
      feeding($, {
        command: () => scripts.watch(watched),
        onLine: () => Promise.resolve(),
        onTrouble: trouble("watch"),
      }),
    );
  }
  if (watched.length > 0) {
    watch = watchFeed();
  }

  async function lookAtRepositories(): Promise<void> {
    const now = await scripts.repositories();
    if (now === undefined) return;
    if (now.slice().sort().join("\n") === watched.slice().sort().join("\n")) return;
    watched = now;
    if (watch !== undefined) {
      watch.restart();
    } else if (now.length > 0) {
      watch = watchFeed();
    }
  }

  running.stops.push(
    $.clock.every(POINT_POLL_MS, () => void guarded(() => pollPoints(false))).cancel,
    $.clock.every(AGENT_LOOK_MS, () => void guarded(lookWhileBusy)).cancel,
    $.clock.every(BAND_MS, () => void guarded(refreshBand)).cancel,
    $.clock.every(WATCH_REPOSITORIES_MS, () => void guarded(lookAtRepositories)).cancel,
  );
  void guarded(() => pollPoints(true));
}

export async function stopRunning($: Engine, running: Running): Promise<void> {
  stopTimers(running);
  running.isUp = false;
  await markUp($, false);
}
