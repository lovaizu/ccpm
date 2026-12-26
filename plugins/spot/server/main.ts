// What is made as the server starts, and in what order. Run it with Bun in the session's working
// folder, with the settings that environment.ts reads.
import { chmodSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import * as v from "../packages/valibot.js";
import { parsed } from "../contract/message";
import { diffsOf } from "./domain/diff";
import { filesIn } from "./domain/files";
import { Session } from "./domain/session";
import { settingsIn } from "./domain/settings";
import { Threads } from "./domain/threads";
import {
  pageHostOf,
  servedOnFirstFree,
  settingsOf,
  type Settings,
  WrongSetting,
} from "./environment";
import { modHandler } from "./handlers/mod";
import { pageHandler } from "./handlers/page";
import { Stream } from "./handlers/stream";
import { fileSystemIn } from "./infra/fileSystem";
import { gitIn } from "./infra/git";
import { githubIn } from "./infra/github";
import { storageIn, Unreadable, type KeptWork } from "./infra/storage";

// The page as built, where dev/spot/vite.config.ts writes it.
const DIST = join(import.meta.dir, "..", "dist");
// spot's version, as its manifest holds it once, which the page shows in its About.
const { version } = parsed(
  v.object({ version: v.string() }),
  JSON.parse(readFileSync(join(import.meta.dir, "..", ".claude-plugin", "plugin.json"), "utf-8")),
  "spot's manifest must name its version",
);

function fail(message: string): never {
  console.error(`spot: ${message}`);
  process.exit(2);
}

let settings: Settings;
try {
  settings = settingsOf(process.env);
} catch (error) {
  /* istanbul ignore if -- settingsOf() throws WrongSetting alone */
  if (!(error instanceof WrongSetting)) throw error;
  fail(error.message);
}

// The work is kept at the top of the repository that the page shows, so that the page names each
// file by one path, whatever folder of it the session has moved to.
const git = gitIn(process.cwd());
const fileSystem = fileSystemIn(git.top);
const storage = storageIn(git.top, settings.data);

function readRecords() {
  try {
    const work = storage.readWork();
    // Read at each use, and here too, so that no server starts on a file that it can't read.
    storage.readPreferences();
    return work;
  } catch (error) {
    if (error instanceof Unreadable) fail(`${error.message}, then run /spot:up again`);
    throw error;
  }
}

const work = readRecords();
const stream = new Stream();
const threads = new Threads({
  work,
  working: settings.working,
  keep: (work: KeptWork) => storage.keepWork(work),
  tell: (event, data) => stream.tell(event, data),
});
const diffs = diffsOf(git, githubIn(git.top));
const session = new Session({ diffs, tell: (header) => stream.tell("session", header) });
const userSettings = settingsIn({
  read: () => storage.readPreferences(),
  keep: (preferences) => storage.keepPreferences(preferences),
  fileSystem,
});
const domain = {
  threads,
  session,
  diffs,
  files: filesIn(git, fileSystem),
  settings: userSettings,
};

// The host is known once the server listens, before any request comes.
const expected = { host: "", token: settings.token };
const answerPage = pageHandler(domain, { expected, stream, version, dist: DIST });
// A server that starts again for a page left open, on the port that the page links to, takes that
// port alone.
const port = servedOnFirstFree(settings.ports, (tried) => {
  const server = Bun.serve({
    hostname: settings.address,
    port: tried,
    fetch: answerPage,
  });
  return (
    server.port ??
    /* istanbul ignore next -- Bun gives no port to a server on a Unix socket alone */ 0
  );
});
if (port === undefined) {
  fail(`port ${settings.ports.join(", ")} of ${settings.address} is in use`);
}
expected.host = pageHostOf(settings.address, port);

const answerMod = modHandler(domain, {
  stream,
  // The port is free once the server ends.
  stop() {
    rmSync(settings.socket, { force: true });
    process.exit(0);
  },
});
rmSync(settings.socket, { force: true });
Bun.serve({
  unix: settings.socket,
  fetch: answerMod,
});
// Only the user who started the session reaches the mod's side.
chmodSync(settings.socket, 0o600);

// The page reads a file again once it's told that the file changed.
fileSystem.watch((path) => stream.tell("changed", { path }));
console.log(`ready http://${expected.host}/`);
void session.readHeader();
