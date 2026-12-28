import { chmodSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import * as v from "../packages/valibot.js";
import { parsed } from "../contract/message";
import { CommandQueue } from "./domain/commandQueue";
import { diffsOf } from "./domain/diff";
import { filesIn } from "./domain/files";
import { PermissionWaits } from "./domain/permissionWaits";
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

const DIST = join(import.meta.dir, "..", "dist");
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

const git = gitIn(process.cwd());
const fileSystem = fileSystemIn(git.top);
const storage = storageIn(git.top, settings.data);

function refuseUnreadablePreferences(): void {
  storage.readPreferences();
}

function readRecords() {
  try {
    const work = storage.readWork();
    refuseUnreadablePreferences();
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
  commands: new CommandQueue(),
  permissions: new PermissionWaits(),
  diffs,
  files: filesIn(git, fileSystem),
  settings: userSettings,
};

const expected = { host: "", token: settings.token };
const answerPage = pageHandler(domain, { expected, stream, version, dist: DIST });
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
chmodSync(settings.socket, 0o600);

fileSystem.watch((path) => stream.tell("changed", { path }));
console.log(`ready http://${expected.host}/`);
void session.readHeader();
