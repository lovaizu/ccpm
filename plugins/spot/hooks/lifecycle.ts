import type { EngineInterface, Timer } from "claude-code";
import * as v from "../packages/valibot.js";
import { isEveryAddress, newToken, tokenFragmentOf, tokenIn } from "../contract/address";
import { JsonObject, parsed } from "../contract/message";
import { listenAddressOf, startResultOf, sandboxOf, type Sandbox } from "./domain/sandbox";
import { isPublished, Refused, serverClient } from "./infra/serverClient";

const PULL_MS = 250;
const SESSION_ID_CHARS_THAT_FIT_SOCKET_PATH = 8;
const READY = /^ready (\S+)$/m;

const KeptForResume = JsonObject({ token: v.string(), address: v.string(), port: v.string() });

type KeptForResume = v.InferOutput<typeof KeptForResume>;

type Running = {
  listenAddress: string;
  keptUnderSession?: string;
  url: string;
  socket: string;
  pull: Timer;
  isStopping: boolean;
  ended: Promise<void>;
};

export type Server = { running?: Running };

export type ServerCallbacks = {
  working: () => string[];
  tick: (socket: string) => void;
  started: () => Promise<void>;
  ended: () => void;
};

function storeKeyOfSession(sessionId: string): string {
  return `served:${sessionId}`;
}

async function keptForResumeOf(
  $: EngineInterface,
  sessionId: string,
): Promise<KeptForResume | undefined> {
  const stored = await $.store.get(storeKeyOfSession(sessionId));
  if (stored === undefined) return undefined;
  return parsed(
    KeptForResume,
    stored,
    "what spot kept of its server for this session isn't a token, an address and a port",
  );
}

async function keepWhileRunning(
  $: EngineInterface,
  running: Running,
  sessionId: string,
): Promise<void> {
  const { port, hash } = new URL(running.url);
  const token = tokenIn(hash) ?? /* istanbul ignore next -- start() puts it there */ "";
  try {
    await $.store.set(storeKeyOfSession(sessionId), {
      token,
      address: running.listenAddress,
      port,
    });
    if (running.keptUnderSession !== undefined)
      await $.store.delete(storeKeyOfSession(running.keptUnderSession));
    running.keptUnderSession = sessionId;
  } catch (error) {
    /* istanbul ignore if -- the engine throws Error alone */
    if (!(error instanceof Error)) throw error;
    $.ui.toast(
      `spot: claude --resume may not start this server again as it should, as what spot keeps of it wasn't written: ${error.message}`,
    );
  }
}

async function forget($: EngineInterface): Promise<void> {
  try {
    await $.store.delete(storeKeyOfSession(await $.session.id()));
  } catch (error) {
    /* istanbul ignore if -- the engine throws Error alone */
    if (!(error instanceof Error)) throw error;
    $.ui.toast(
      `spot: claude --resume may start the server again, as what spot keeps of it wasn't removed: ${error.message}`,
    );
  }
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
  kept: KeptForResume,
  callbacks: ServerCallbacks,
): Promise<string> {
  const hooked = await $.process.hookEnv();
  const shortSessionId = hooked.CLAUDE_CODE_SESSION_ID?.slice(
    0,
    SESSION_ID_CHARS_THAT_FIT_SOCKET_PATH,
  );
  const socket = `${hooked.CLAUDE_PLUGIN_DATA}/${shortSessionId}.sock`;
  const env = {
    SPOT_TOKEN: kept.token,
    SPOT_ADDRESS: kept.address,
    SPOT_PORT: kept.port,
    SPOT_SOCKET: socket,
    SPOT_DATA:
      hooked.CLAUDE_PLUGIN_DATA ??
      /* istanbul ignore next -- Claude Code names each plugin's data folder */ "",
    SPOT_WORKING: callbacks.working().join(","),
  };
  let hasEnded: () => void;
  const ended = new Promise<void>((resolve) => (hasEnded = resolve));
  const page = await serve($, env, (said) => {
    const stopped = server.running;
    stopped?.pull.cancel();
    server.running = undefined;
    callbacks.ended();
    hasEnded();
    if (stopped?.isStopping === true) return;
    $.ui.toast(
      `spot: the server stopped. Run /spot:up to start it again.${said === "" ? "" : ` It said: ${said}`}`,
    );
  });
  const url = `${page}${tokenFragmentOf(kept.token)}`;
  server.running = {
    listenAddress: kept.address,
    url,
    socket,
    pull: $.clock.every(PULL_MS, () => callbacks.tick(socket)),
    isStopping: false,
    ended,
  };
  await keepWhileRunning($, server.running, await $.session.id());
  await callbacks.started();
  return url;
}

export async function up(
  $: EngineInterface,
  server: Server,
  callbacks: ServerCallbacks,
): Promise<{ result: string } | { deny: string }> {
  const sandboxName = await $.env.get("SANDBOX_NAME");
  let sandbox: Sandbox;
  try {
    sandbox = sandboxOf(sandboxName);
  } catch (error) {
    /* istanbul ignore if -- sandboxOf() throws Error alone */
    if (!(error instanceof Error)) throw error;
    return { deny: error.message };
  }
  const address =
    server.running?.listenAddress ??
    listenAddressOf(sandbox, (await $.env.get("SPOT_ADDRESS")) ?? "");
  let url: string;
  try {
    url =
      server.running?.url ??
      (await start($, server, { token: newToken(), address, port: "" }, callbacks));
  } catch (error) {
    /* istanbul ignore if -- the engine and spot's code throw Error alone */
    if (!(error instanceof Error)) throw error;
    return { deny: `spot: the server didn't start: ${error.message}` };
  }
  const isPortPublished =
    sandbox.isInsideSbx && isEveryAddress(address) && (await isPublished($, url));
  return { result: startResultOf(sandbox, address, url, isPortPublished) };
}

export async function down(
  $: EngineInterface,
  server: Server,
  stopping: () => Promise<void>,
): Promise<{ result: string } | { deny: string }> {
  const running = server.running;
  if (running === undefined) {
    await forget($);
    return { result: "spot's server doesn't run in this session, so there was nothing to stop." };
  }
  running.isStopping = true;
  await stopping();
  try {
    await serverClient($, running.socket).stop();
  } catch (error) {
    if (error instanceof Refused) {
      running.isStopping = false;
      return { deny: `spot: the server didn't stop: ${error.message}` };
    }
  }
  await running.ended;
  await forget($);
  const { port } = new URL(running.url);
  return {
    result: `spot's server stopped, and port ${port} is free. The next /spot:up goes on where you left off.`,
  };
}

export async function resume(
  $: EngineInterface,
  server: Server,
  sessionId: string,
  callbacks: ServerCallbacks,
): Promise<void> {
  try {
    const kept = await keptForResumeOf($, sessionId);
    if (kept !== undefined) await start($, server, kept, callbacks);
  } catch (error) {
    /* istanbul ignore if -- the engine and spot's code throw Error alone */
    if (!(error instanceof Error)) throw error;
    $.ui.toast(
      `spot: the server didn't start again as the session resumed: ${error.message}. Run /spot:up to start it.`,
    );
  }
}

export async function follow($: EngineInterface, server: Server, sessionId: string): Promise<void> {
  const running = server.running;
  if (running !== undefined && running.keptUnderSession !== sessionId)
    await keepWhileRunning($, running, sessionId);
}
