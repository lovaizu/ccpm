import type { EngineInterface, HttpResponse } from "claude-code";
import { proofOf, tokenIn } from "../../contract/address";
import { type Command, commandsOf } from "../../contract/commands";
import { jsonOf } from "../../contract/message";
import { bodyOf, type ToldByMod } from "../../contract/mod";
import { modelAnswerOf, type WorkerModel } from "../../contract/models";
import { MOD_ROUTES, PROBE_PATH } from "../../contract/routes";
import {
  type Decision,
  permissionAnswerOf,
  type PermissionRequest,
  type Thread,
  threadsOf,
} from "../../contract/thread";

const ANY_HOST_URL_OVER_SOCKET = "http://spot";
const LONGEST_ENGINE_FETCH_MS = 600_000;

const HOST_LOOPBACK_FROM_SANDBOX = "host.docker.internal";

export class Refused extends Error {}
export class Unreached extends Error {}

export function whyOf(error: unknown): string {
  return error instanceof Refused || error instanceof Unreached ? error.message : String(error);
}

export type ServerClient = {
  commands(): Promise<Command[]>;
  review(): Promise<Thread[]>;
  model(): Promise<WorkerModel | undefined>;
  tell(told: ToldByMod): Promise<void>;
  ask(request: PermissionRequest & { id: string }): Promise<Decision | undefined>;
  stop(): Promise<void>;
};

export function serverClient($: EngineInterface, socket: string): ServerClient {
  async function answerTo(
    path: string,
    init: { method?: "POST"; body?: string; timeoutMs?: number } = {},
  ): Promise<string> {
    let answered: HttpResponse;
    try {
      answered = await $.http.fetch(`${ANY_HOST_URL_OVER_SOCKET}${path}`, {
        ...init,
        socketPath: socket,
      });
    } catch (error) {
      /* istanbul ignore if -- the engine throws Error alone */
      if (!(error instanceof Error)) throw error;
      throw new Unreached(String(error));
    }
    if (!answered.ok) throw new Refused(answered.text.trim().replace(/^spot: /, ""));
    return answered.text;
  }

  return {
    commands: async () =>
      commandsOf(jsonOf(await answerTo(MOD_ROUTES.commands), "the server's commands")),
    review: async () => threadsOf(jsonOf(await answerTo(MOD_ROUTES.review), "the server's review")),
    model: async () =>
      modelAnswerOf(jsonOf(await answerTo(MOD_ROUTES.model), "the server's workers' model")).model,
    tell: async (told) => {
      await answerTo(told.to, { method: "POST", body: JSON.stringify(bodyOf(told)) });
    },
    ask: async (request) => {
      const answered = await answerTo(MOD_ROUTES.permissions, {
        method: "POST",
        body: JSON.stringify(request),
        timeoutMs: LONGEST_ENGINE_FETCH_MS,
      });
      return permissionAnswerOf(jsonOf(answered, "the server's answer to a permission request"))
        .decision;
    },
    stop: async () => {
      await answerTo(MOD_ROUTES.stop, { method: "POST" });
    },
  };
}

export async function isPublished($: EngineInterface, url: string): Promise<boolean> {
  const page = new URL(url);
  const token = tokenIn(page.hash) ?? "";
  let answer: { ok: boolean; text: string };
  try {
    answer = await $.http.fetch(`http://${HOST_LOOPBACK_FROM_SANDBOX}:${page.port}${PROBE_PATH}`);
  } catch {
    return false;
  }
  return answer.ok && answer.text.trim() === (await proofOf(token));
}
