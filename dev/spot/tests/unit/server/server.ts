// spot's server as a test runs it: a process of its own in a repository of the test's, with the
// settings that the mod gives it, reached by the page's requests on its port and by the mod's on its
// socket.
import { afterEach } from "bun:test";
import type { Subprocess } from "bun";
import { join } from "node:path";
import { newFolder } from "../folders";
import { envOf, PLUGIN } from "../processes";

/** The token that the tests' server admits the page by. */
export const TOKEN = "AAAAAAAAAAAAAAAAAAAAAA";

/** How a server that the test started ended: its exit code and what it wrote. */
export type Ended = { exitCode: number | null; stdout: string; stderr: string };

/** A server that the test started, as the page and the mod reach it. */
export type Server = {
  /** The page's address, `http://<host>:<port>`. */
  page: string;
  /** The path of the mod's socket. */
  socket: string;
  /** The folder of the user's preferences. */
  data: string;
  /** Sends the page's request to `path`, with the token and the page's Origin. */
  ask: (path: string, init?: RequestInit) => Promise<Response>;
  /** Sends the mod's request to `path` on the socket. */
  tell: (path: string, init?: RequestInit) => Promise<Response>;
  /** Has the mod stop the server, and gives how it ended. */
  stop: () => Promise<Ended>;
};

// The servers that a test started, which end with it however it ends.
const started: Subprocess[] = [];
afterEach(() => {
  for (const server of started.splice(0)) server.kill();
});

/** Gives a port that nothing listens on now. */
export function freePort(): number {
  const probe = Bun.serve({ port: 0, hostname: "127.0.0.1", fetch: () => new Response() });
  const port = probe.port as number;
  probe.stop(true);
  return port;
}

/**
 * The environment that the mod starts the server with, on `port`, its socket and the user's
 * preferences in a new folder.
 */
export function settingsFor(port: number): Record<string, string> {
  const folder = newFolder();
  return {
    SPOT_TOKEN: TOKEN,
    SPOT_ADDRESS: "127.0.0.1",
    SPOT_PORT: String(port),
    SPOT_SOCKET: join(folder, "spot.sock"),
    SPOT_DATA: join(folder, "data"),
  };
}

// Starts the server in the folder `top` with `settings`, as the mod starts it.
function spawnServer(top: string, settings: Record<string, string>) {
  return Bun.spawn(["bun", join(PLUGIN, "server", "index.ts")], {
    cwd: top,
    env: envOf(settings),
    stdout: "pipe",
    stderr: "pipe",
  });
}

// How `server` ended, once it ends, `stdout` being all that it printed. Its standard error is read
// as its standard output is, so that neither fills and holds the server up.
async function endedOf(
  server: Subprocess<"ignore", "pipe", "pipe">,
  stdout: string | Promise<string>,
): Promise<Ended> {
  const [printed, stderr, exitCode] = await Promise.all([
    stdout,
    new Response(server.stderr).text(),
    server.exited,
  ]);
  return { exitCode, stdout: printed, stderr };
}

/**
 * Starts the server in the folder `top` with `settings`, and gives how it ended where it ends
 * without printing that it's ready.
 */
export async function runServer(top: string, settings: Record<string, string>): Promise<Ended> {
  const server = spawnServer(top, settings);
  return endedOf(server, new Response(server.stdout).text());
}

/** Starts the server in the folder `top` and gives it once it prints that it's ready. */
export async function startServer(
  top: string,
  settings = settingsFor(freePort()),
): Promise<Server> {
  const server = spawnServer(top, settings);
  started.push(server);
  const reader = server.stdout.getReader();
  let printed = "";
  while (!printed.includes("\n")) {
    const { done, value } = await reader.read();
    if (done) throw new Error(`the server ended: ${await new Response(server.stderr).text()}`);
    printed += new TextDecoder().decode(value);
  }
  // The port that the server took, which it picks where SPOT_PORT is empty.
  const page = /^ready (\S+)\/$/m.exec(printed)?.[1] ?? "";
  const socket = settings.SPOT_SOCKET as string;
  return {
    page,
    socket,
    data: settings.SPOT_DATA as string,
    ask: (path, init = {}) =>
      fetch(`${page}${path}`, {
        ...init,
        headers: { Origin: page, "X-Spot-Token": TOKEN, ...init.headers },
      }),
    tell: (path, init = {}) => fetch(`http://spot${path}`, { ...init, unix: socket }),
    stop: async () => {
      await fetch("http://spot/stop", { method: "POST", unix: socket });
      let stdout = printed;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        stdout += new TextDecoder().decode(value);
      }
      return endedOf(server, stdout);
    },
  };
}
