// How spot's server is reached, and what its answer means.
import type { EngineInterface, HttpResponse } from "claude-code";
import { PROBE_PATH, proofOf, tokenIn } from "../../contract/address";
import { type Command, commandsOf } from "../../contract/commands";
import { jsonOf } from "../../contract/message";
import type { ToldByMod } from "../../contract/mod";
import { modelAnswerOf, type WorkerModel } from "../../contract/models";
import {
  type Decision,
  permissionAnswerOf,
  type PermissionRequest,
  type Thread,
  threadsOf,
} from "../../contract/thread";

// The host that the mod's requests name; the Unix socket, not the name, reaches the server.
const SOCKET_URL = "http://spot";
// The longest that the engine lets a fetch wait; past it, a permission request goes to the
// terminal's dialog.
const PERMISSION_WAIT_MS = 600_000;

export class Refused extends Error {}
export class Unreached extends Error {}

export type ServerClient = {
  commands(): Promise<Command[]>;
  review(): Promise<Thread[]>;
  model(): Promise<WorkerModel | undefined>;
  tell(told: ToldByMod): Promise<void>;
  ask(request: PermissionRequest & { id: string }): Promise<Decision | undefined>;
  stop(): Promise<void>;
};

function bodyOf(told: ToldByMod): unknown {
  if (told.to === "/session") return told.status;
  if (told.to === "/messages") return { id: told.id, ...told.said };
  if (told.to === "/endings") return { id: told.id, ...told.ending };
  const { to: _, ...body } = told;
  return body;
}

// Made anew in each hook, as Claude Code refuses the calls of a `$` whose dispatch has ended.
export function serverClient($: EngineInterface, socket: string): ServerClient {
  // The engine counts no time of a hook's call of $ against the hook's budget, as it would a wait
  // of the hook's own.
  async function answerTo(
    path: string,
    init: { method?: "POST"; body?: string; timeoutMs?: number } = {},
  ): Promise<string> {
    let answered: HttpResponse;
    try {
      answered = await $.http.fetch(`${SOCKET_URL}${path}`, { ...init, socketPath: socket });
    } catch (error) {
      /* istanbul ignore if -- the engine throws Error alone */
      if (!(error instanceof Error)) throw error;
      throw new Unreached(String(error));
    }
    if (!answered.ok) throw new Refused(answered.text.trim().replace(/^spot: /, ""));
    return answered.text;
  }

  return {
    commands: async () => commandsOf(jsonOf(await answerTo("/commands"), "the server's commands")),
    review: async () => threadsOf(jsonOf(await answerTo("/review"), "the server's review")),
    model: async () =>
      modelAnswerOf(jsonOf(await answerTo("/model"), "the server's workers' model")).model,
    tell: async (told) => {
      await answerTo(told.to, { method: "POST", body: JSON.stringify(bodyOf(told)) });
    },
    ask: async (request) => {
      const answered = await answerTo("/permissions", {
        method: "POST",
        body: JSON.stringify(request),
        timeoutMs: PERMISSION_WAIT_MS,
      });
      return permissionAnswerOf(jsonOf(answered, "the server's answer to a permission request"))
        .decision;
    },
    stop: async () => {
      await answerTo("/stop", { method: "POST" });
    },
  };
}

// Whether the page's port is published to the host of the Docker Sandbox (sbx) that the session
// runs in. The sandbox reaches the host's loopback as host.docker.internal.
export async function isPublished($: EngineInterface, url: string): Promise<boolean> {
  const page = new URL(url);
  const token = tokenIn(page.hash) ?? "";
  let answer: { ok: boolean; text: string };
  try {
    answer = await $.http.fetch(`http://host.docker.internal:${page.port}${PROBE_PATH}`);
  } catch {
    // Whatever stops the request, the port doesn't reach this server, and /spot:up says to publish
    // it.
    return false;
  }
  return answer.ok && answer.text.trim() === (await proofOf(token));
}
