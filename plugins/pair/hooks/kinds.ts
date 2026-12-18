// The form of what pair's scripts print and bell reads, so that no other module reads a line.
import type { EngineInterface } from "claude-code";
import * as v from "../packages/valibot.js";

export type Engine = EngineInterface;

const NoticeShape = v.object({ id: v.pipe(v.string(), v.nonEmpty()) });
const PointShape = v.object({
  id: v.pipe(v.string(), v.nonEmpty()),
  piece: v.nullable(
    v.object({
      repository: v.pipe(v.string(), v.nonEmpty()),
      branch: v.pipe(v.string(), v.nonEmpty()),
    }),
  ),
  text: v.pipe(v.string(), v.nonEmpty()),
  said: v.array(v.string()),
});
const STAGES = ["working", "settling", "asks-you", "restarting", "stopped"] as const;
const PieceLineShape = v.object({
  name: v.pipe(v.string(), v.nonEmpty()),
  stage: v.picklist(STAGES),
  minutesInStage: v.nullable(v.pipe(v.number(), v.integer(), v.minValue(0))),
  progress: v.nullable(v.pipe(v.string(), v.nonEmpty())),
});
const AgentTurnShape = v.object({
  state: v.picklist(["none", "running", "ended", "gone"]),
  ends: v.pipe(v.number(), v.integer(), v.minValue(0)),
});
const PieceShape = v.object({ repository: v.pipe(v.string(), v.nonEmpty()) });

/** A notice as the sessions script printed it: bell reads its `id` and hands the line on whole. */
export type Notice = { id: string; line: string };

export type Point = v.InferOutput<typeof PointShape>;

export type Stage = (typeof STAGES)[number];

/** One piece's line of the glance, its age counted in whole minutes from 0, and none for a piece that runs on no computer and asks nothing. */
export type PieceLine = v.InferOutput<typeof PieceLineShape>;

/** What `sessions notice-agent turn` prints: `ends` counts the turns that ended, from 0, so that
 * each end is met once. */
export type AgentTurn = v.InferOutput<typeof AgentTurnShape>;

export type Read<T> = { isRead: true; value: T } | { isRead: false; line: string };

function jsonOf(line: string): unknown {
  try {
    return JSON.parse(line);
  } catch {
    return undefined;
  }
}

function read<T>(line: string, shape: v.GenericSchema<unknown, T>): Read<T> {
  const parsed = v.safeParse(shape, jsonOf(line));
  return parsed.success ? { isRead: true, value: parsed.output } : { isRead: false, line };
}

function readEach<T>(text: string, shape: v.GenericSchema<unknown, T>): Read<T[]> {
  const values: T[] = [];
  for (const line of text.split("\n")) {
    if (line.trim() === "") continue;
    const one = read(line, shape);
    if (!one.isRead) return one;
    values.push(one.value);
  }
  return { isRead: true, value: values };
}

export function noticeOf(line: string): Read<Notice> {
  const one = read(line, NoticeShape);
  return one.isRead ? { isRead: true, value: { id: one.value.id, line } } : one;
}

export function pointOf(line: string): Read<Point> {
  return read(line, PointShape);
}

export function pieceLinesOf(text: string): Read<PieceLine[]> {
  return readEach(text, PieceLineShape);
}

export function agentTurnOf(line: string): Read<AgentTurn> {
  return read(line, AgentTurnShape);
}

export function repositoriesOf(text: string): Read<string[]> {
  const pieces = readEach(text, PieceShape);
  if (!pieces.isRead) return pieces;
  return { isRead: true, value: [...new Set(pieces.value.map((piece) => piece.repository))] };
}
