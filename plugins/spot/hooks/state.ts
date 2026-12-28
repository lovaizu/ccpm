import type { Thread } from "../contract/thread";
import type { Asked } from "./domain/prompts";
import { Heard } from "./domain/heard";
import { Untold } from "./domain/untold";
import { Workers } from "./domain/workers";
import type { Server } from "./lifecycle";

export type Call = {
  id: string;
  agentId: string;
  tool: string;
  input: Record<string, unknown>;
  settled: Promise<void>;
};

type PermissionEnded = { id: string; request: string };

export type Mod = {
  server: Server;
  isMainTurnRunning: boolean;
  isPulling: boolean;
  toldPullRefusal?: string;
  workers: Workers<Asked>;
  heard: Heard;
  lastReadReview: Thread[];
  isReviewOwed: boolean;
  untold: Untold;
  runningWorkerCalls: Set<Call>;
  permissionsEnded: PermissionEnded[];
};

export function newMod(): Mod {
  return {
    server: {},
    isMainTurnRunning: false,
    isPulling: false,
    workers: new Workers(),
    heard: new Heard(),
    lastReadReview: [],
    isReviewOwed: true,
    untold: new Untold(),
    runningWorkerCalls: new Set(),
    permissionsEnded: [],
  };
}
