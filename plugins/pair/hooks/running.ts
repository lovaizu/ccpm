// What runs while pair's conversation is up: the loops and the timers, started and stopped together.
import { markUp } from "./conversation";
import type { Ended, Feeding } from "./feed";
import { feeding } from "./feed";
import type { Handover } from "./handover";
import { handoverOf } from "./handover";
import type { Hold } from "./hold";
import { holdOf } from "./hold";
import type { Engine } from "./kinds";
import { noticeOf } from "./kinds";
import { registerNoticeAgent } from "./notice-agent";
import type { Points } from "./point";
import { pointsOf } from "./point";
import type { Scripts } from "./scripts";
import { scriptsOf } from "./scripts";
import { linesOf } from "./band";
import { registerTools } from "./tools";

// An idle conversation shows a point at most this long after it comes, as the user answers at the pace of reading; a turn that runs shows none, and its end polls.
export const POINT_POLL_MS = 2000;
// How stale a piece's line may be: a stage lasts minutes, and each look runs a script.
export const BAND_MS = 5000;
// How soon a CI watch takes in a repository of a piece that started: within the minutes that the
// watch itself takes to find a failure.
export const WATCH_REPOSITORIES_MS = 60_000;

const BAND = { plugin: "pair", key: "band" } as const;

export type Parts = { scripts: Scripts; handover: Handover; hold: Hold; points: Points };

/** What one load of the mod keeps of the conversation's run, which `register` makes once. */
export type Running = {
  isUp: boolean;
  /** What the conversation runs with, or undefined where it never started. */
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
  await registerNoticeAgent($);
  await registerTools($);
  const scripts = scriptsOf($);
  const handover = handoverOf($);
  const made = { scripts, handover, hold: holdOf($, scripts), points: pointsOf($, scripts) };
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
      await scripts.raiseTrouble(`The wait printed a line that is not a notice: ${read.line}`);
      return;
    }
    const given = await handover.give(read.value);
    if (given.isGiven) return;
    await scripts.raiseOpen(given.leftIds);
    await scripts.raiseTrouble(`The notice agent couldn't take a notice: ${given.why}`);
  }

  const trouble = (name: string) => async (ended: Ended) =>
    scripts.raiseTrouble(`The ${name} ended with exit ${ended.code}: ${ended.said}`);

  running.stops = [];
  const track = (feed: Feeding): Feeding => {
    running.stops.push(feed.stop);
    return feed;
  };
  track(feeding($, { command: scripts.wait, onLine: onNotice, onTrouble: trouble("wait") }));

  let watched = await scripts.repositories();
  let watch: Feeding | undefined;
  function watchFeed(): Feeding {
    return track(
      feeding($, {
        command: () => scripts.watch(watched),
        onLine: () => Promise.resolve(),
        onTrouble: trouble("CI watch"),
      }),
    );
  }
  if (watched.length > 0) {
    watch = watchFeed();
  }

  async function lookAtRepositories(): Promise<void> {
    const now = await scripts.repositories();
    if (now.slice().sort().join("\n") === watched.slice().sort().join("\n")) return;
    watched = now;
    if (watch !== undefined) {
      watch.restart();
    } else if (now.length > 0) {
      watch = watchFeed();
    }
  }

  async function refreshBand(): Promise<void> {
    const lines = linesOf(await scripts.glance(), await scripts.openPoint());
    await $.state.set(BAND, lines);
  }

  running.stops.push(
    $.clock.every(POINT_POLL_MS, () => void guarded(() => made.points.poll(false))).cancel,
    $.clock.every(BAND_MS, () => void guarded(refreshBand)).cancel,
    $.clock.every(WATCH_REPOSITORIES_MS, () => void guarded(lookAtRepositories)).cancel,
  );
  void guarded(() => made.points.poll(true));
}

export async function stopRunning($: Engine, running: Running): Promise<void> {
  for (const stop of running.stops) stop();
  running.stops = [];
  running.isUp = false;
  await markUp($, false);
}
