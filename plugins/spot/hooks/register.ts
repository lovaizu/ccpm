import type { EngineInterface, Register } from "claude-code";
import { pull } from "./commands";
import { SAID_SCHEMA } from "../contract/thread";
import { THREAD_DESCRIPTION } from "./domain/prompts";
import { type ServerCallbacks, down, follow, resume, up } from "./lifecycle";
import { answerFromCard, inputOf, watchingCall } from "./permissions";
import { refresh, setBusy, tellReview } from "./session";
import { type Mod, newMod } from "./state";
import { keepReview, tellThreads } from "./telling";
import { takeReport, writeToThread } from "./works";

const NO_INPUT = { type: "object", properties: {}, additionalProperties: false };

function serverCallbacks($: EngineInterface, mod: Mod): ServerCallbacks {
  return {
    working: () => mod.untold.working(mod.workers.underWay()),
    tick: (socket) => void pull($, mod, socket),
    started: async () => {
      await tellThreads($, mod);
      if (mod.isReviewOwed) await tellReview($, mod);
      void refresh($, mod);
    },
    ended: () => void mod.permissionsEnded.splice(0),
  };
}

export const register: Register = (on) => {
  const mod = newMod();

  on("session.start", async ($, e, next) => {
    await $.tool.register({
      name: "start",
      description:
        "Starts spot's server for /spot:up, or finds the one this session runs, and gives what /spot:up tells the user, for /spot:up to say in the user's language. Call it only as /spot:up says, and run /spot:up to start spot's page.",
      inputSchema: NO_INPUT,
    });
    await $.tool.register({
      name: "stop",
      description:
        "Stops spot's server that this session runs, for /spot:dn, and gives what /spot:dn tells the user, for /spot:dn to say in the user's language. Call it only as /spot:dn says, and run /spot:dn to stop spot's page.",
      inputSchema: NO_INPUT,
    });
    await $.tool.register({
      name: "thread",
      description: THREAD_DESCRIPTION,
      inputSchema: SAID_SCHEMA,
    });
    return next(e);
  });

  on("tool.run", { tool: "mcp__spot__start" }, ($) => up($, mod.server, serverCallbacks($, mod)));
  on("tool.run", { tool: "mcp__spot__stop" }, ($) => down($, mod.server, () => keepReview($, mod)));

  on("tool.call", { tool: "mcp__spot__thread" }, ($, e) =>
    writeToThread($, mod, e.agentId, inputOf(e)),
  );

  on("tool.call", async ($, e, next) => {
    const { agentId } = e;
    const work = mod.workers.workOf(agentId);
    if (agentId === undefined || work === undefined) return next(e);
    return watchingCall(mod, { id: work.id, agentId, tool: e.tool, input: inputOf(e) }, () =>
      next(e),
    );
  });

  on("classic.PermissionRequest", async ($, e, next) => {
    const beneath = await next(e);
    if (beneath.decision !== undefined) return beneath;
    const asking = { agentId: e.agent_id, tool: e.tool_name, input: e.tool_input };
    const decision = await answerFromCard($, mod, asking);
    return decision === undefined ? beneath : { decision };
  });

  on("turn.start", ($, e, next) => {
    if (e.agentId === undefined) setBusy($, mod, true);
    return next(e);
  });

  on("turn.complete", ($, e, next) => {
    if (e.agentId !== undefined) return next(e);
    setBusy($, mod, false);
    void refresh($, mod);
    return next(e);
  });

  on("agent.report", async ($, e, next) => {
    const work = mod.workers.workOf(e.agentId);
    if (work === undefined) return next(e);
    return takeReport($, mod, work, e);
  });

  on("classic.SessionStart", async ($, e, next) => {
    if (e.source === "compact") {
      void refresh($, mod);
      return next(e);
    }
    if (mod.server.running?.socket !== undefined) {
      await follow($, mod.server, e.session_id);
      void tellReview($, mod);
      void refresh($, mod);
      return next(e);
    }
    mod.isReviewOwed = true;
    if (e.source === "resume") void resume($, mod.server, e.session_id, serverCallbacks($, mod));
    return next(e);
  });
};
