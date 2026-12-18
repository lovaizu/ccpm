// How bell asks pair's scripts: each command line and what its output means.
import type { AgentTurn, Engine, Notice, PieceLine, Point, Read } from "./kinds";
import type { Thing, Words } from "./words";
import { wordsOf } from "./words";
import { agentTurnOf, noticeOf, pieceLinesOf, pointOf, repositoriesOf } from "./kinds";

export type Command = { argv: string[]; env: Record<string, string> };

export type Scripts = {
  wait: () => Promise<Command>;
  watch: (repositories: string[]) => Promise<Command>;
  reopen: () => Promise<void>;
  raiseOpen: (ids: string[]) => Promise<void>;
  raiseTrouble: (text: string) => Promise<void>;
  nextPoint: (again: boolean) => Promise<Point | undefined>;
  openPoint: () => Promise<Point | undefined>;
  glance: () => Promise<PieceLine[]>;
  /** Undefined where records refuses with exit 1, as before the user names their private
   * repository, which a later look meets again. */
  repositories: () => Promise<string[] | undefined>;
  open: () => Promise<Notice[]>;
  agentTurn: () => Promise<AgentTurn>;
  /** Starts the notice agent's session where none runs, or wakes it, with the notices' lines as
   * its word; the script refuses while its turn runs, which rejects. */
  agentGive: (lines: string[]) => Promise<void>;
  agentStop: () => Promise<void>;
};

function valueOf<T>(read: Read<T>, what: Thing, words: Words): T {
  if (!read.isRead) throw new Error(words.notRead(what, read.line));
  return read.value;
}

export function scriptsOf($: Engine): Scripts {
  const argvOf = (name: string, ...args: string[]) => [
    "python3",
    `${$.plugin.root}/domain/scripts/${name}`,
    ...args,
  ];

  async function run(argv: string[], input?: string): Promise<string> {
    const ran = await runOf(argv, input);
    if (ran.exitCode !== 0) {
      throw new Error(
        ran.stderr.trim() || (await wordsOf($)).silentExit(argv.slice(1).join(" "), ran.exitCode),
      );
    }
    return ran.stdout;
  }

  async function runOf(argv: string[], input?: string) {
    return $.process.run(argv, {
      env: await $.process.hookEnv(),
      ...(input === undefined ? {} : { stdin: input }),
    });
  }

  async function pointOfRun(argv: string[]): Promise<Point | undefined> {
    const line = (await run(argv)).split("\n").find((each) => each.trim() !== "");
    return line === undefined ? undefined : valueOf(pointOf(line), "point", await wordsOf($));
  }

  return {
    wait: async () => ({
      argv: argvOf("sessions", "notice", "wait"),
      env: await $.process.hookEnv(),
    }),
    watch: async (repositories) => {
      if (repositories.length === 0) {
        throw new Error((await wordsOf($)).noRepository);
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
      valueOf(
        pieceLinesOf(await run(argvOf("sessions", "session", "glance"))),
        "pieceLine",
        await wordsOf($),
      ),
    repositories: async () => {
      const argv = argvOf("records", "piece", "list");
      const ran = await runOf(argv);
      if (ran.exitCode === 1) return undefined;
      if (ran.exitCode !== 0) {
        throw new Error(
          ran.stderr.trim() || (await wordsOf($)).silentExit("records piece list", ran.exitCode),
        );
      }
      return valueOf(repositoriesOf(ran.stdout), "piece", await wordsOf($));
    },
    open: async () => {
      const notices: Notice[] = [];
      for (const line of (await run(argvOf("sessions", "notice", "list"))).split("\n")) {
        if (line.trim() !== "") notices.push(valueOf(noticeOf(line), "notice", await wordsOf($)));
      }
      return notices;
    },
    agentTurn: async () =>
      valueOf(
        agentTurnOf(await run(argvOf("sessions", "notice-agent", "turn"))),
        "turn",
        await wordsOf($),
      ),
    agentGive: async (lines) =>
      void (await run(
        argvOf("sessions", "notice-agent", "give", await $.session.cwd()),
        lines.join("\n"),
      )),
    agentStop: async () => void (await run(argvOf("sessions", "notice-agent", "stop"))),
  };
}
