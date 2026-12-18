// How pairbell asks pair's scripts: each command line and what its output means.
import type { Engine, Notice, PieceLine, Point, Read } from "./kinds";
import { noticeOf, pieceLinesOf, pointOf, repositoriesOf } from "./kinds";

export type Command = { argv: string[]; env: Record<string, string> };

export type Scripts = {
  wait: () => Promise<Command>;
  watch: (repositories: string[]) => Promise<Command>;
  reopen: () => Promise<void>;
  raiseOpen: (ids: string[]) => Promise<void>;
  raiseTrouble: (text: string) => Promise<void>;
  nextPoint: (again: boolean) => Promise<Point | undefined>;
  /** The point that is open, or undefined: what `points open` prints. */
  openPoint: () => Promise<Point | undefined>;
  glance: () => Promise<PieceLine[]>;
  repositories: () => Promise<string[]>;
  open: () => Promise<Notice[]>;
};

function valueOf<T>(read: Read<T>, what: string): T {
  if (!read.isRead) throw new Error(`pair printed a line that is not ${what}: ${read.line}`);
  return read.value;
}

export function scriptsOf($: Engine): Scripts {
  const argvOf = (name: string, ...args: string[]) => [
    "python3",
    `${$.plugin.root}/domain/scripts/${name}`,
    ...args,
  ];

  async function run(argv: string[], input?: string): Promise<string> {
    const ran = await $.process.run(argv, {
      env: await $.process.hookEnv(),
      ...(input === undefined ? {} : { stdin: input }),
    });
    if (ran.exitCode !== 0) {
      throw new Error(
        ran.stderr.trim() ||
          `${argv.slice(1).join(" ")} ended with exit ${ran.exitCode} and said nothing`,
      );
    }
    return ran.stdout;
  }

  async function pointOfRun(argv: string[]): Promise<Point | undefined> {
    const line = (await run(argv)).split("\n").find((each) => each.trim() !== "");
    return line === undefined ? undefined : valueOf(pointOf(line), "a point");
  }

  return {
    wait: async () => ({
      argv: argvOf("sessions", "notice", "wait"),
      env: await $.process.hookEnv(),
    }),
    watch: async (repositories) => {
      if (repositories.length === 0) {
        throw new Error("a watch needs a repository to watch, and none was given");
      }
      return {
        argv: argvOf("ci", "pulls", "watch", ...repositories),
        env: await $.process.hookEnv(),
      };
    },
    reopen: async () => void (await run(argvOf("sessions", "notice", "reopen"))),
    raiseOpen: async (ids) => void (await run(argvOf("sessions", "notice", "raise-open", ...ids))),
    raiseTrouble: async (text) => void (await run(argvOf("sessions", "notice", "trouble"), text)),
    nextPoint: (again) => pointOfRun(argvOf("points", "next", ...(again ? ["--again"] : []))),
    openPoint: () => pointOfRun(argvOf("points", "open")),
    glance: async () =>
      valueOf(pieceLinesOf(await run(argvOf("sessions", "session", "glance"))), "a piece's line"),
    repositories: async () =>
      valueOf(repositoriesOf(await run(argvOf("records", "piece", "list"))), "a piece"),
    open: async () => {
      const notices: Notice[] = [];
      for (const line of (await run(argvOf("sessions", "notice", "list"))).split("\n")) {
        if (line.trim() !== "") notices.push(valueOf(noticeOf(line), "a notice"));
      }
      return notices;
    },
  };
}
