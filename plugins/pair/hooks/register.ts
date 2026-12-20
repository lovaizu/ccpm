// Which event of Claude Code goes to which module of bell.
import type { Register } from "claude-code";
import { calledOf, isUp, markUp } from "./conversation";
import { drawNothing, drawPoint } from "./look";
import { isEveryOwn, isOwn, mark, newMarked } from "./own-calls";
import { refusedSend } from "./messaging";
import { deniedWhy } from "./reserved";
import { newRunning, start, stopRunning } from "./running";
import { END_TURN, NOT_ANSWER, STOP } from "./tool-names";
import { endTurn, notAnswer, stop } from "./tools";

export const register: Register = (on) => {
  const running = newRunning();
  const marked = newMarked();

  on("skill.prompt", async ($, e, next) => {
    if (calledOf(e) === "up") {
      await markUp($, true);
      await start($, running);
    }
    return next(e);
  });

  on("session.start", async ($, e, next) => {
    if (await isUp($)) await start($, running);
    return next(e);
  });

  on("turn.start", async ($, e, next) => {
    const parts = running.parts;
    if (e.agentId === undefined && parts !== undefined) {
      await parts.points.turnStarted();
      await parts.hold.begin();
    }
    return next(e);
  });

  on("turn.complete", async ($, e, next) => {
    const parts = running.parts;
    if (e.agentId === undefined && parts !== undefined) {
      await parts.hold.finish();
      await parts.points.turnEnded();
    }
    return next(e);
  });

  on("tool.call", async ($, e, next) => {
    await mark($, marked, e);
    return next(e);
  });

  on("tool.call", { tool: "Bash" }, (_$, e, next) => {
    const why = deniedWhy(e);
    return why === undefined ? next(e) : { deny: why };
  });

  on("session.send", async ($, e, next) => (await refusedSend($, e)) ?? next(e));

  on("tool.run", { tool: END_TURN }, ($, e, next) => {
    const parts = running.parts;
    return parts === undefined ? next(e) : endTurn(e, parts.hold);
  });

  on("tool.run", { tool: NOT_ANSWER }, ($, e, next) => {
    const parts = running.parts;
    return parts === undefined ? next(e) : notAnswer(e, parts.hold);
  });

  on("tool.run", { tool: STOP }, ($, e, next) => {
    const parts = running.parts;
    if (parts === undefined) return next(e);
    return stop($, e, { ...parts, stopRunning: () => stopRunning($, running) });
  });

  on("ui.render", { plugin: "pair", component: "point" }, (_$, e, next) => {
    const text = e.props.text;
    return typeof text === "string" ? drawPoint(text) : next(e);
  });

  for (const component of ["ToolUse", "ToolResult"] as const) {
    on("ui.render", { plugin: "*", component }, (_$, e, next) =>
      !e.props.isExpanded && isOwn(marked, e.props) ? drawNothing() : next(e),
    );
  }

  on("ui.render", { plugin: "*", component: "ToolGroup" }, (_$, e, next) =>
    !e.props.isExpanded && isEveryOwn(marked, e.props.calls) ? drawNothing() : next(e),
  );

  on("classic.Stop", async (_$, e, next) => {
    const parts = running.parts;
    if (e.agent_id !== undefined || parts === undefined) return next(e);
    const may = await parts.hold.mayEnd();
    return may.mayEnd ? next(e) : { block: may.why };
  });
};
