// spot's server runs as a process of its own, as the mod starts it, so that a case reaches it as
// the page and the mod do.
import { afterEach } from "bun:test";
import type { Subprocess } from "bun";
import { join } from "node:path";
import * as v from "valibot";
import { newFolder, OWN_GIT } from "../folders";
import { envOf, PLUGIN } from "../processes";
import { ghAnswering } from "./gh";

const TOKEN = "AAAAAAAAAAAAAAAAAAAAAA";

export type Ended = { exitCode: number | null; stdout: string; stderr: string };

export type Server = {
  page: string;
  socket: string;
  data: string;
  ask: (path: string, init?: RequestInit) => Promise<Response>;
  tell: (path: string, init?: RequestInit) => Promise<Response>;
  stop: () => Promise<Ended>;
  /** Ends the server at once, as a crash does, so that it clears nothing away. */
  crash: () => Promise<void>;
};

const started: Subprocess[] = [];
afterEach(() => {
  for (const server of started.splice(0)) server.kill();
});

export function freePort(): number {
  const probe = Bun.serve({ port: 0, hostname: "127.0.0.1", fetch: () => new Response() });
  const port = v.parse(v.number(), probe.port);
  probe.stop(true);
  return port;
}

export function settingsFor(port: number) {
  const folder = newFolder();
  return {
    SPOT_TOKEN: TOKEN,
    SPOT_ADDRESS: "127.0.0.1",
    SPOT_PORT: String(port),
    SPOT_SOCKET: join(folder, "spot.sock"),
    SPOT_DATA: join(folder, "data"),
  };
}

// The server asks `gh` of the header as it starts, and the machine's own writes into the case's
// folder, at times after the case has removed it, so each case's server takes a double.
function spawnServer(top: string, settings: Record<string, string>) {
  const { PATH } = ghAnswering("a branch with no pull request");
  return Bun.spawn(["bun", join(PLUGIN, "server", "main.ts")], {
    cwd: top,
    env: envOf({ ...OWN_GIT, PATH, ...settings }),
    stdout: "pipe",
    stderr: "pipe",
  });
}

// Its standard error is read as its standard output is, so that neither fills and holds the server
// up.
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

export async function runServer(top: string, settings: Record<string, string>): Promise<Ended> {
  const server = spawnServer(top, settings);
  return endedOf(server, new Response(server.stdout).text());
}

export async function startServer(
  top: string,
  settings: ReturnType<typeof settingsFor> & Record<string, string> = settingsFor(freePort()),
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
  // Read from what it prints, as it picks the port where SPOT_PORT is empty.
  const page = /^ready (\S+)\/$/m.exec(printed)?.[1] ?? "";
  const socket = settings.SPOT_SOCKET;
  return {
    page,
    socket,
    data: settings.SPOT_DATA,
    ask: (path, init = {}) =>
      fetch(`${page}${path}`, {
        ...init,
        headers: { Origin: page, "X-Spot-Token": TOKEN, ...init.headers },
      }),
    tell: (path, init = {}) => fetch(`http://spot${path}`, { ...init, unix: socket }),
    crash: async () => {
      server.kill("SIGKILL");
      await server.exited;
    },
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
