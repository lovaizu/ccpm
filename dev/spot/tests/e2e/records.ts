import { readFileSync } from "node:fs";
import { join } from "node:path";
import * as v from "valibot";
import { parsed } from "../../../../plugins/spot/contract/message";
import {
  CARDS,
  GOLDEN_PATH,
  HTML_FILE,
  JSON_FILE,
  LANE_WIDTH,
  LAYOUT,
  PR_DIFF,
  QUESTION,
  RETURN,
  TRANSLATION,
} from "./case";

export const RECORDS = {
  run: "run.json",
  page: "page.jsonl",
  mod: "mod.jsonl",
  server: "server.log",
} as const;

export function linesOf<const TSchema extends v.GenericSchema>(
  schema: TSchema,
  folder: string,
  file: string,
): v.InferOutput<TSchema>[] {
  const path = join(folder, file);
  return readFileSync(path, "utf-8")
    .split("\n")
    .filter((line) => line !== "")
    .map((line, index) =>
      parsed(
        schema,
        JSON.parse(line),
        `${path}:${index + 1} must be a line that the E2E test writes`,
      ),
    );
}

const STEP_NAMES = [
  GOLDEN_PATH,
  QUESTION,
  PR_DIFF,
  LANE_WIDTH,
  HTML_FILE,
  JSON_FILE,
  TRANSLATION,
  CARDS,
  RETURN,
  LAYOUT,
].flatMap((played) => played.steps.map((step) => step.name));

export const PageLine = v.object({
  at: v.number(),
  kind: v.picklist(["did", "then"]),
  name: v.picklist(STEP_NAMES),
  passed: v.boolean(),
  saw: v.optional(v.unknown()),
  error: v.optional(v.string()),
});
export type PageLine = v.InferOutput<typeof PageLine>;

export const RunRecord = v.object({
  case: v.string(),
  spot: v.string(),
  bun: v.string(),
  playwright: v.string(),
  chromium: v.string(),
  claudeCode: v.string(),
  model: v.string(),
  gh: v.optional(v.string()),
  // The folder that stands for the stand-in in a recorded work.
  project: v.optional(v.string()),
  start: v.object({ head: v.string(), isClean: v.boolean(), isWorkKept: v.boolean() }),
  end: v.optional(v.object({ status: v.string(), error: v.optional(v.string()) })),
});
export type RunRecord = v.InferOutput<typeof RunRecord>;

const Fields = v.record(v.string(), v.unknown());

export const ModLine = v.variant("kind", [
  v.object({
    at: v.number(),
    kind: v.literal("took"),
    id: v.string(),
    command: v.string(),
    params: Fields,
  }),
  v.object({
    at: v.number(),
    kind: v.picklist(["started", "sent"]),
    id: v.string(),
    thread: v.string(),
    agent: v.string(),
    asked: v.string(),
    work: v.nullable(v.string()),
  }),
  v.object({
    at: v.number(),
    kind: v.literal("posted"),
    path: v.string(),
    body: Fields,
    status: v.number(),
  }),
  v.object({ at: v.number(), kind: v.literal("wrote"), id: v.string(), path: v.string() }),
  v.object({ at: v.number(), kind: v.literal("handed over"), id: v.string(), note: v.string() }),
  v.object({ at: v.number(), kind: v.literal("ran"), script: v.string(), exitCode: v.number() }),
]);
export type ModLine = v.InferOutput<typeof ModLine>;
