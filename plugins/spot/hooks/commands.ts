import type { EngineInterface } from "claude-code";
import type { Command } from "../contract/commands";
import { workOf } from "./domain/prompts";
import {
  type Completed,
  type Completion,
  namesCame,
  namesRequest,
  passageEnded,
  passagePartsOf,
  passageRequest,
} from "./domain/translation";
import { serverClient, Unreached, whyOf } from "./infra/serverClient";
import { tellEndedPermissions } from "./permissions";
import type { Mod } from "./state";
import { tellPageIfServing, tellThreads } from "./telling";
import { stopWork, takeWork } from "./works";

async function askModel(
  $: EngineInterface,
  mod: Mod,
  id: string,
  asked: {
    request: Completion;
    partsOf?: (nextWritten: string) => unknown[];
    result: (completed: Completed) => unknown;
  },
): Promise<unknown> {
  const reply = $.model.stream(asked.request);
  for await (const { text } of reply) {
    const part = asked.partsOf?.(text) ?? [];
    if (part.length > 0) {
      await tellPageIfServing($, mod, { to: "/parts", id, part }, "part of a translation");
    }
  }
  return asked.result(await reply.result);
}

async function dispatch(
  $: EngineInterface,
  mod: Mod,
  command: Exclude<Command, { command: "stop" }>,
): Promise<unknown> {
  switch (command.command) {
    case "comment":
    case "reply":
      return takeWork($, mod, workOf(command));
    case "passage": {
      const { params } = command;
      return askModel($, mod, command.id, {
        request: passageRequest(params),
        partsOf: passagePartsOf(params),
        result: (completed) => passageEnded(completed, params),
      });
    }
    case "names":
      return askModel($, mod, command.id, {
        request: namesRequest(command.params),
        result: namesCame,
      });
    case "compact":
    case "clear": {
      const ran = await $.command.run({ command: command.command });
      return { text: ran.text ?? "" };
    }
  }
}

async function runCommand(
  $: EngineInterface,
  mod: Mod,
  command: Exclude<Command, { command: "stop" }>,
): Promise<void> {
  let result: unknown;
  try {
    result = await dispatch($, mod, command);
  } catch (error) {
    result = { error: `spot: ${command.command} failed: ${whyOf(error)}` };
  }
  const told = { to: "/results", id: command.id, result } as const;
  await tellPageIfServing($, mod, told, `the result of ${command.command}`);
}

export async function pull($: EngineInterface, mod: Mod, socket: string): Promise<void> {
  if (mod.isPulling) return;
  mod.isPulling = true;
  tellEndedPermissions($, mod);
  let commands: Command[] = [];
  try {
    commands = await serverClient($, socket).commands();
    mod.toldPullRefusal = undefined;
  } catch (error) {
    const why = whyOf(error);
    if (!(error instanceof Unreached) && why !== mod.toldPullRefusal) {
      mod.toldPullRefusal = why;
      $.ui.toast(`spot: the page's commands didn't reach the session: ${why}`);
    }
    mod.isPulling = false;
    return;
  }
  for (const command of commands) {
    if (command.command === "stop") stopWork($, mod, command.params.exchanges);
    else void runCommand($, mod, command);
  }
  await tellThreads($, mod);
  mod.isPulling = false;
}
