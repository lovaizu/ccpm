// The records that each run of the E2E test keeps in its folder, and the form of each, which the
// harness and the double write, and the checks and the report read.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { StepName } from "./case";

/** The record files of a run, in its folder. */
export const RECORDS = {
  run: "run.json",
  page: "page.jsonl",
  mod: "mod.jsonl",
  server: "server.log",
} as const;

/** Gives the record `file` of the run in `folder`, one value of JSON for each line, in order. */
export function linesOf<Line>(folder: string, file: string): Line[] {
  return readFileSync(join(folder, file), "utf-8")
    .split("\n")
    .filter((line) => line !== "")
    .map((line) => JSON.parse(line) as Line);
}

/** What the record of the page keeps of each step, one line each, with the time it ended. */
export type PageLine = {
  at: number;
  kind: "did" | "then";
  name: StepName;
  passed: boolean;
  saw?: unknown;
  error?: string;
};

/** What a run took, and, once it ended, how, as run.json keeps it. */
export type RunRecord = {
  case: string;
  spot: string;
  bun: string;
  playwright: string;
  chromium: string;
  claudeCode: string;
  model: string;
  /** The version of the gh whose record the double of GitHub CLI replays, where the case has one. */
  gh?: string;
  start: { head: string; isClean: boolean; isWorkKept: boolean };
  end?: { status: string; error?: string };
};

/** What the double of the mod keeps in its record, one line each, with the time it happened. */
export type ModLine =
  | { at: number; kind: "took"; id: string; command: string; params: Record<string, unknown> }
  | {
      at: number;
      kind: "started" | "sent";
      id: string;
      thread: string;
      agent: string;
      asked: string;
      work: string | null;
    }
  | { at: number; kind: "posted"; path: string; body: Record<string, unknown>; status: number }
  | { at: number; kind: "wrote"; id: string; path: string }
  | { at: number; kind: "handed over"; id: string; note: string }
  | { at: number; kind: "ran"; script: string; exitCode: number };
