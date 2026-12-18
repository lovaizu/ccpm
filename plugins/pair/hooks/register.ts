// Which event of Claude Code goes to which module of bell.
import type { Register } from "claude-code";
import { readBand } from "./band";
import { calledOf, isUp, markUp } from "./conversation";
import { drawBand, drawPoint } from "./look";
import { deniedWhy } from "./reserved";
import { newRunning, start, stopRunning } from "./running";
import { END_TURN, NOT_ANSWER, STOP } from "./tool-names";
import { endTurn, notAnswer, stop } from "./tools";

export const register: Register = (on) => {
  const running = newRunning();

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
      if ((await parts.points.turnEnded()) !== undefined) await parts.refreshBand();
    }
    return next(e);
  });

  on("tool.call", { tool: "Bash" }, (_$, e, next) => {
    const why = deniedWhy(e);
    return why === undefined ? next(e) : { deny: why };
  });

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

  on("ui.render", { plugin: "pair", component: "AbovePrompt" }, async ($, e, next) => {
    return drawBand(await readBand($)) ?? next(e);
  });

  on("ui.render", { plugin: "pair", component: "point" }, (_$, e, next) => {
    const text = e.props.text;
    return typeof text === "string" ? drawPoint(text) : next(e);
  });

  on("classic.Stop", async (_$, e, next) => {
    const parts = running.parts;
    if (e.agent_id !== undefined || parts === undefined) return next(e);
    const may = await parts.hold.mayEnd();
    return may.mayEnd ? next(e) : { block: may.why };
  });
};
