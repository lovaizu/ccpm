import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { StepName } from "./case";

export const RECORDS = {
  run: "run.json",
  page: "page.jsonl",
  mod: "mod.jsonl",
  server: "server.log",
} as const;

export function linesOf<Line>(folder: string, file: string): Line[] {
  return readFileSync(join(folder, file), "utf-8")
    .split("\n")
    .filter((line) => line !== "")
    .map((line) => JSON.parse(line) as Line);
}

export type PageLine = {
  at: number;
  kind: "did" | "then";
  name: StepName;
  passed: boolean;
  saw?: unknown;
  error?: string;
};

export type RunRecord = {
  case: string;
  spot: string;
  bun: string;
  playwright: string;
  chromium: string;
  claudeCode: string;
  model: string;
  gh?: string;
  start: { head: string; isClean: boolean; isWorkKept: boolean };
  end?: { status: string; error?: string };
};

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
