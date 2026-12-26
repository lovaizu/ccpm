// When spot's server starts, stops, and starts again.
import type { EngineInterface, Timer } from "claude-code";
import * as v from "../packages/valibot.js";
import { isEveryAddress, newToken, tokenFragmentOf } from "../contract/address";
import { JsonObject, parsed } from "../contract/message";
import { addressOf, startResultOf, judgmentOf, type Judgment } from "./domain/sandbox";
import { isPublished, Refused, serverClient } from "./infra/serverClient";

const PULL_MS = 250;
const READY = /^ready (\S+)$/m;

// What `claude --resume` needs of a session's server to start it again as it was, so that the page
// left open links to it again.
const Served = JsonObject({ token: v.string(), address: v.string(), port: v.string() });

type Served = v.InferOutput<typeof Served>;

type Running = {
  served: Served;
  url: string;
  socket: string;
  pull: Timer;
  isStopping: boolean;
  ended: Promise<void>;
};

/** The server that this session runs, with `running` absent while none does. */
export type Server = { running?: Running };

// What the rest of the mod does as the server's life goes on. None takes `$`, as Claude Code
// follows it only into a function that's called by its name, so each holds its caller's.
export type Around = {
  /** The works that the next server is to leave under way. */
  working: () => string[];
  /** Each time the page's commands are due. */
  tick: (socket: string) => void;
  /** Once a server listens, before its URL goes back. */
  started: () => Promise<void>;
  /** Once a server has ended, however it ended. */
  ended: () => void;
};

// One key for each session, as several sessions may end with a server each.
function keyOf(sessionId: string): string {
  return `served:${sessionId}`;
}

async function takeServed($: EngineInterface, sessionId: string): Promise<Served | undefined> {
  const key = keyOf(sessionId);
  const kept = await $.store.get(key);
  if (kept === undefined) return undefined;
  await $.store.delete(key);
  return parsed(
    Served,
    kept,
    "what spot kept of its server for this session isn't a token, an address and a port",
  );
}

function serve(
  $: EngineInterface,
  env: Record<string, string>,
  stopped: (said: string) => void,
): Promise<string> {
  return new Promise((resolve, reject) => {
    let isReady = false;
    let printed = "";
    let said = "";
    // The stream rejects its first pull alone, where the server can't start, as the engine's types
    // say, so a rejection comes only before the server is ready.
    void (async () => {
      const server = $.process.spawn({ argv: ["bun", `${$.plugin.root}/server/main.ts`], env });
      for await (const { stream, text } of server) {
        if (stream === "stderr") said += text;
        else printed += text;
        const page = isReady ? undefined : READY.exec(printed)?.[1];
        if (page !== undefined) {
          isReady = true;
          resolve(page);
        }
      }
      if (isReady) stopped(said.trim());
      else reject(new Error(said.trim() || "the server stopped before it was ready"));
    })().catch(reject);
  });
}

async function start(
  $: EngineInterface,
  server: Server,
  served: Served,
  around: Around,
): Promise<string> {
  const hooked = await $.process.hookEnv();
  // The session's id in full would take the socket's path past the 103 bytes that the server
  // allows.
  const socket = `${hooked.CLAUDE_PLUGIN_DATA}/${hooked.CLAUDE_CODE_SESSION_ID?.slice(0, 8)}.sock`;
  const env = {
    SPOT_TOKEN: served.token,
    SPOT_ADDRESS: served.address,
    SPOT_PORT: served.port,
    SPOT_SOCKET: socket,
    SPOT_DATA:
      hooked.CLAUDE_PLUGIN_DATA ??
      /* istanbul ignore next -- Claude Code names each plugin's data folder */ "",
    SPOT_WORKING: around.working().join(","),
  };
  // For /spot:dn to wait on. Promise.withResolvers would say it in one line, but the engine's
  // library, ES2023, has none.
  let hasEnded: () => void;
  const ended = new Promise<void>((resolve) => (hasEnded = resolve));
  const page = await serve($, env, (said) => {
    const stopped = server.running;
    stopped?.pull.cancel();
    server.running = undefined;
    around.ended();
    hasEnded();
    // The user who ran /spot:dn hears of the stop from its answer.
    if (stopped?.isStopping === true) return;
    $.ui.toast(
      `spot: the server stopped. Run /spot:up to start it again.${said === "" ? "" : ` It said: ${said}`}`,
    );
  });
  const url = `${page}${tokenFragmentOf(served.token)}`;
  server.running = {
    served: { ...served, port: new URL(page).port },
    url,
    socket,
    pull: $.clock.every(PULL_MS, () => around.tick(socket)),
    isStopping: false,
    ended,
  };
  await around.started();
  return url;
}

// SANDBOX_NAME comes from outside the mod, so a value that names no sandbox is refused before the
// server starts. SPOT_ADDRESS goes to the server as it stands, which refuses a wrong one.
export async function up(
  $: EngineInterface,
  server: Server,
  around: Around,
): Promise<{ result: string } | { deny: string }> {
  const sandboxName = await $.env.get("SANDBOX_NAME");
  let judgment: Judgment;
  try {
    judgment = judgmentOf(sandboxName);
  } catch (error) {
    /* istanbul ignore if -- judgmentOf() throws Error alone */
    if (!(error instanceof Error)) throw error;
    return { deny: error.message };
  }
  const address =
    server.running?.served.address ?? addressOf(judgment, (await $.env.get("SPOT_ADDRESS")) ?? "");
  let url: string;
  try {
    url =
      server.running?.url ??
      (await start($, server, { token: newToken(), address, port: "" }, around));
  } catch (error) {
    /* istanbul ignore if -- the engine and spot's code throw Error alone */
    if (!(error instanceof Error)) throw error;
    return { deny: `spot: the server didn't start: ${error.message}` };
  }
  // Each /spot:up asks again, as the user publishes the port once an earlier answer said to. A
  // published port can't open the page of a server on one address, so that asks nothing.
  const isPortPublished =
    judgment.isInsideSbx && isEveryAddress(address) && (await isPublished($, url));
  return { result: startResultOf(judgment, address, url, isPortPublished) };
}

/** `stopping` is what the mod still reads of the server before it stops. */
export async function down(
  $: EngineInterface,
  server: Server,
  stopping: () => Promise<void>,
): Promise<{ result: string } | { deny: string }> {
  const running = server.running;
  if (running === undefined) {
    return { result: "spot's server doesn't run in this session, so there was nothing to stop." };
  }
  running.isStopping = true;
  await stopping();
  try {
    await serverClient($, running.socket).stop();
  } catch (error) {
    // A server that refuses goes on, so its end never comes. One that doesn't answer may have
    // ended before its answer reached the mod; its end below is what counts.
    if (error instanceof Refused) {
      running.isStopping = false;
      return { deny: `spot: the server didn't stop: ${error.message}` };
    }
  }
  await running.ended;
  const { port } = new URL(running.url);
  return {
    result: `spot's server stopped, and port ${port} is free. The next /spot:up goes on where you left off.`,
  };
}

/** In a new process, so that a session that ran the server has it again. */
export async function resume(
  $: EngineInterface,
  server: Server,
  sessionId: string,
  around: Around,
): Promise<void> {
  try {
    const served = await takeServed($, sessionId);
    if (served !== undefined) await start($, server, served, around);
  } catch (error) {
    /* istanbul ignore if -- the engine and spot's code throw Error alone */
    if (!(error instanceof Error)) throw error;
    $.ui.toast(
      `spot: the server didn't start again as the session resumed: ${error.message}. Run /spot:up to start it.`,
    );
  }
}

export async function keep($: EngineInterface, server: Server, sessionId: string): Promise<void> {
  if (server.running !== undefined) await $.store.set(keyOf(sessionId), server.running.served);
}
