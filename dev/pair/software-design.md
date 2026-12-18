# Software design: bell, the notice agent, and the scripts and records they change (#279)

This design rests on [dev/pair/architecture.md](architecture.md) as it stands on this
branch and on the steering's decisions. It holds the skeleton, then the test cases, which lie as test
files under `dev/pair/tests/`.

The first design's skeleton passed `tsc` 6.0.3 of `dev/checks/typescript` against Claude Code
2.1.352's `claude-code.d.ts`, and `pyrefly` 1.4.0 with `dev/checks/python/pyproject.toml` (Python 3.9),
then `ruff`; the case files passed `pyrefly`, `ruff`, `vulture`, `pylint`'s copied-code check, `oxlint`,
`oxfmt`, and `jscpd` as `check.sh` runs them. The mend for the notice agent's session and for the point
shown whole in the conversation (`agent-end.ts`, `handover.ts`, `scripts.ts`, `kinds.ts`, `point.ts`, `band.ts`,
`look.tsx`, `running.ts`, `tools.ts`, `register.ts`, `sessions/notice_agent.py`, and `background.py`) was
read against the code and Claude Code's files and followed from call to call, but `tsc` and `pyrefly`
aren't installed in this sandbox, so no type checker ran over it, and the first build of task 026
checks it. Task 026 writes each skeleton file where its heading says, under `plugins/pair/`, and
changes each case in `dev/pair/tests/` to the cases below.

## What this design settled

Each was left open by the architecture or the mod API.

- **When bell's wait and CI watch start.** On `/pair:up`, not at `session.start`. A `skill.prompt`
  hook on pair's own `up` marks the conversation as pair's, with `$.state.set(..., { lasts:
  "transcript" })`, so that a resume or a reload of the mod, whose `session.start` then finds the
  mark, starts them again. A session that never saw `/pair:up` (a piece's session, the evaluator, the
  CI agent, and the notice agent, each loading pair by `--plugin-dir`) finds no mark, so its `session.start` registers no
  tool, spawns no process, and sets no timer. `session.start` can't tell them apart, as its input
  holds only `cwd`, `surface`, and `isInteractive` (`claude-code.d.ts:18411-18425`), and a piece in
  herdr is interactive too. Backup that doesn't rest on the mod: the sessions script's wait and the CI
  watch each refuse to run beside a live one on the computer (`single.py`), and a hook on `tool.call`
  denies the model running either, or the notice agent's commands (`reserved.ts`).
- **The notice agent is a session of its own.** The sessions script starts it as `claude --bg --agent
  pair:notice-agent --name "pair notice-agent" --permission-mode bypassPermissions -- <word>`, as
  `role.py` starts a role, the word being pair's folder and the data folder on two lines, then the
  notices, as the session's Bash holds no `CLAUDE_PLUGIN_DATA` (Claude Code gives it to hooks), and the mod asks the script (`sessions notice-agent give`) instead of
  starting anything itself. Where the session's turn has ended, the script stops it, and resumes it with
  the notices (`claude stop <id>`, `claude --resume <session> --bg -- <word>`), as `background.say`
  gives a piece a word; a session that is in a turn is not stopped, so the script refuses and bell
  holds the notices until the turn has ended. The user's second trial saw this way show nothing in
  the conversation, and `$.agent.spawn` showed "Waiting for 1 background agent to finish" there in
  the first (the steering's decisions). Its definition is a file, `plugins/pair/agents/notice-agent.md`,
  as the evaluator's and the CI agent's are, so that `--agent` finds it; `permissionMode` is no field
  of a plugin's agent file that this design has read, so the flag carries it, as the trial did.
- **The notice agent's turn end is known as a role's is, and comes back to no one.** pair's Stop hook
  (`sessions notice keep`) finds the session by its id in the notice agent's record, as `role.is_role`
  and `role.ended` do (`role.py:39`), and writes into the record that the turn ended, with the turn's
  a count of ends. It keeps no notice: a role's end is a notice for the notice agent,
  and the notice agent's own end as one would wake it for each of its ends, without end. As a role's
  end is, a turn that ends with work in flight (`background_tasks`, `session_crons`) is no end, as
  that work wakes it. The hook's other events in that session (the word's `UserPromptSubmit`, a
  clear) change nothing.
- **How bell learns the end.** By a look each second at `sessions notice-agent turn`, which prints
  `{ state, ends }`: `none` (no session), `running` (a turn runs), `ended`, `gone` (the record
  holds a session that Claude Code's list no longer has, because the user stopped or removed it, or it
  failed). A process of the script that waits for the end would be one more loop to keep running; the
  look runs only while a notice is held or sent and not yet ended (`handover.isBusy`), so that an idle
  conversation spends nothing. A notice that comes meanwhile waits in bell's queue, and goes as one
  word, in the order it came, at the first look that finds no turn running.
- **The notice agent's end.** The steering decides it: a notice that bell sent as the agent's turn
  ended and that stays open goes once to the agent again (`handover.retry`), and becomes a point only
  if it is still open when the next end comes. So `agent-end.takeEnd` retries each sent notice that is
  open and was never retried, and raises as a point each sent notice that is open and was retried;
  `Handover.retriedIds` holds who was retried until the notice leaves the ledger's open states. A
  `gone` session raises each open sent notice at once with one trouble point, and the next `give`
  starts a new session.
- **The session lasts until `/pair:dn`.** Its turn's end is no end of the session, so `mcp__pair__stop`
  stops and removes it by `sessions notice-agent stop` once the notices that the stops made are
  settled or the wait is out. A crash that leaves it is no harm: the next `give` wakes it, or starts a
  new one where Claude Code's list has none.
- **How many lines the band holds.** One line for each piece, at most five, then one line `+N more`
  where pieces are left out, and nothing else: the open point shows in the conversation, as the
  point's own decision below says. The files give no number for the band's limits
  (`claude-code.d.ts:15886-15898`), and a row past them draws nothing, so six lines at most keep
  within what the user's second trial showed. Each piece line reads `<branch> · <stage> · <age>`, the branch being the piece's name as
  the user knows it, the stage one of `working`, `pair is handling it`, `waiting for your answer`, `starting anew`, and
  `stopped`, and the age `just now` or `N min`, the whole minutes in the stage. Each of these is
  worded in the user's language, which is Japanese where the `language` of Claude Code's settings
  names Japanese and English where it names another or none, as the setting is free text. A mark such as `▶`
  or `⏳` was tried and left, as `⏳` read as waiting on the user and no text of the user's own
  explained the marks. The words lie in two places and nowhere else: `hooks/words.ts` for bell,
  which reads the setting by `$.settings.read({ key: "language" })`, and `scripts/words.py` for
  the scripts, which read `settings.json` of `CLAUDE_CONFIG_DIR` or `~/.claude`; the notice agent
  writes each point, reason, and progress in that language itself. The words of the user's
  language include bell's own troubles, such as a wait that ended with an exit code, and the
  scripts' texts of a notice raised as it came, such as `<repository> <branch> needs you.`. A piece
  that runs on no computer reads `<branch> · stopped · <progress>`, with no age while no point of it waits, as no stage clock runs
  for it: `glance.py` reads its record in the clone as it lies, with no sync, and the record's
  progress holds each CI failure that waits with it, which the notice agent noted. A piece whose point waits on the user reads `waiting for your answer`, as `glance.py` gives it
  the stage `asks-you`, and a piece that asks
  the user comes first, then the one longest in its stage, a piece with no age counting as 0, so that
  the lines left out are the newest. The longest a progress line may be is not known: the user's try
  confirms that the band shows it whole.
- **When the next point shows.** Only once the turn has ended, never by a poll inside it. `point.ts`
  keeps in `$.state` whether a main turn runs (`turn.start` sets it, `turn.complete` clears it, and
  that same hook polls once); the 2 s timer polls only while no turn runs, so a point still reaches
  a user who is away. The orchestrator's `session say --answers` closes a point inside a turn, and
  the next point waits for that turn's end. A reload of the mod loses no flag, as the flag lies in
  `$.state`, not in the module.
- **A start without the private repository still starts whole.** On a first `/pair:up` the user names
  their private repository only in the orchestrator's first steps, so `records piece list` refuses
  at the start. `running.start` takes that as no repository yet, sets every timer, and the 60 s look
  at the repositories spawns the CI watch once one is named; a look that fails later leaves the watch
  as it is. A start that throws partway ends its timers and feeds and clears `isUp`, so that the
  next `/pair:up` starts again.
- **A reload gives the model no point again.** `running.start` asks the script for the open point
  with `--again` at its first poll, as a new conversation must show the one that the last left open.
  The model's user line carries no name, so no row can be asked for it; `point.ts` keeps the
  id of the point whose line and row it appended in `$.state` with `{ lasts: "transcript" }`, as
  `conversation.ts` keeps its mark, and appends no line where that id is the point's. A resume, a
  reload, and a restart of the mod find the id; a new conversation and a `/clear` don't (`reference.md:278`),
  and the line and the row are appended once.
- **A point never stays open by the model's silence.** `hold.ts` holds the turns that begin while a
  point is open. At `turn.start` it keeps the open point's id (`points open`); a turn that ends is let
  go only once the point is closed, which `session say --answers` does, or once the model has called
  `mcp__pair__not_answer` to say the send isn't the answer. Two places ask it, as the files give
  two ends of a turn: `tool.run`'s answer with `isEnd` ends a turn that Stop hooks can't send back
  (`claude-code.d.ts:20922-20927`), so `tools.endTurn` answers a held turn with a result that says
  what to do and no `isEnd`; a turn that ends in text goes by the `classic.Stop` hook, whose answer
  `{ block: reason }` is the settings hook's `decision: "block"` (`claude-code.d.ts:1936-1945`), so
  the model goes on with that reason. The model still gives the answer by `session say`; the mod only
  refuses the end. Where the points script fails, the turn is let go with one trouble point, as no
  failure may hold a turn that the model can't free. Not tried: that the engine raises `classic.Stop`
  of a mod with no settings hook configured, which the types say it does (`claude-code.d.ts:1892-1895`).
- **The open point shows in the conversation, whole, and stays last.** `point.ts` appends, once the
  turn has ended, first the orchestrator's user line, then one `system` row named `pair.point`
  whose one text block is `rowTextOf(point, words)`: the point's text whole, then, where the piece said
  anything in that turn, one line `The piece said:` (in the user's language) and each text whole, in
  order, none cut. A named row has text, so the terminal raises `ui.render` at `{ plugin: "pair",
  component: "point" }` with `props` `{ text }` (`reference.md:271`), and `register.ts` answers it with
  `look.drawPoint`, one `Text` for each line of the text in a column; the engine's own drawing, which ends
  in the text's first line, never shows. The row isn't what the model reads: the system row is a
  notice it never reads, so the user line stays the model's note. The point stays in sight because
  nothing enters the conversation after it: the next point waits for the user's answer
  (`hold.ts`, the 2 s poll's own guard), and pair's own work shows nowhere in the conversation. No other means, such as a
  band line or a pinned row, keeps it in sight, and the point is shown nowhere else. A refusal of the user line
  ends the show before the row, so that a retry appends both once.
- **Which timers.** Each constant carries its reason beside it: points poll 2 s, only while no turn runs, band refresh 5 s,
  the look at the notice agent's turn 1 s, only while a notice is held or sent, and
  watch repositories looked at again 60 s (`running.ts`, the one module that decides when things
  run), the feed's pause after an end that brought nothing 2 s (`feed.ts`), and the stop's wait for open
  notices 60 s (`tools.ts`).
- **The kinds of data.** bell reads three kinds, each in `kinds.ts` by a valibot schema that the
  build bundles into `plugins/pair/packages/` as spot's build does, and each stated for the scripts in
  `plugins/pair/domain/schemas/`, shown in full under The schemas: `notice.schema.json`,
  `point.schema.json`, `glance.schema.json`, `agent-turn.schema.json`, and the notice agent's
  `point-input.schema.json`. The
  scripts' Python types mirror them (`TypedDict`, as JSON is what crosses). A contract case checks
  that one sample of each, as the script prints it, passes both. bell reads a
  notice's `id` alone and hands the line on whole, so that a new field of a notice changes the
  ledger and the schema, not the mod.
- **How a point is made whole by a mechanism.** The notice agent gives `notice raise` a JSON of
  `question`, `options` (two or more, each with what it leads to), `recommendedFrom1`, and `grounds`
  (`domain/schemas/point-input.schema.json`), and the script composes the text. A point with no
  options, with no recommendation, or with no grounds can't be raised, which stops the fifth trouble
  of #279 by the script, not by the agent's care.
- **How a point answers.** `session say <repository> <branch> --answers <point id>` delivers the word,
  then closes the point; with a delivery that fails the point stays open. A word with no `--answers`,
  such as the notice agent's, closes nothing. `points close <id>` exists only for a point that holds no
  piece (pair's own trouble), which the user acknowledges.
- **Where the tests run.** The steering decides it: the mod API's own test kit (`claude plugin test`,
  `claude-code/testing`, `mock.clock`) where it can run the tests from this repository's test folder,
  and otherwise spot's `bun test` with an engine double, as spot's way already runs in CI. The case
  files are written for the kit, at `dev/pair/tests/mod/`; the first task of development tries
  whether the kit runs them from there, and moves them to the bun form if it can't (see Gaps). The
  scripts' cases run by `pytest` in `dev/pair/tests/unit/` with a faked clock: the sessions, points,
  and ci scripts take a `Clock` and a `now_ns`, so that no case waits a real second.

## Skeleton

### Module opening

The decision that each module alone hides. TypeScript lies in `plugins/pair/hooks/`, named by
`hooks/hooks.json`'s `modules` as `./register.ts`; Python lies under `plugins/pair/domain/scripts/`.

| Module | Decision it alone hides |
| --- | --- |
| `hooks/kinds.ts` | The form of what pair's scripts print and bell reads. |
| `hooks/scripts.ts` | The command line of each of pair's scripts that bell runs, and what its output means. |
| `hooks/conversation.ts` | What makes a session pair's conversation, and that it stays one across a reload and a resume. |
| `hooks/feed.ts` | How a script that runs as long as the conversation is kept running, and what its lines and its ends become. |
| `hooks/handover.ts` | Which notices wait for the notice agent and when they go: one word at a time, in the order they came. |
| `hooks/agent-end.ts` | What the end of the notice agent's turn means for the notices that it left open. |
| `hooks/point.ts` | When the next point shows to the user, whole as a row of the conversation, and that its line reaches the model once. |
| `hooks/hold.ts` | Which turn may not end while a point is open, and what lets it end. |
| `hooks/tools.ts` | The tools of bell that the orchestrator calls, and what each call does. |
| `hooks/reserved.ts` | Which commands of pair's scripts only bell runs. |
| `hooks/band.ts` | How many lines of the band show, the pieces', and what each says. |
| `hooks/words.ts` | What bell says to the user itself, in the user's language. |
| `hooks/look.tsx` | How the band draws its lines, and how a point's row draws. |
| `hooks/running.ts` | What runs while the conversation is up: it starts and stops with the conversation. |
| `hooks/register.ts` | Which event of Claude Code goes to which module. |
| `sessions/ledger.py` | The state of each notice on this computer, and who may change it. |
| `sessions/point_input.py` | What makes a point whole, and the text the user reads. |
| `sessions/said.py` | Which texts a piece's session wrote in the turn that a notice ends. |
| `sessions/becoming.py` | How a notice becomes a point. |
| `words.py` | What the scripts say to the user themselves, in the user's language. |
| `sessions/glance.py` | How each piece goes, in stages. |
| `sessions/isolation.py` | What every session that pair starts carries so that it can't message the user's conversation. |
| `sessions/single.py` | That one process of a kind runs on a computer at a time. |
| `sessions/notice_agent.py` | How the notice agent's session is started, woken with notices, and stopped, and how its turn's end becomes known. |
| `points/store.py` | The state of each point on this computer, and that at most one is open. |
| `points/command.py` | What the points script takes and gives. |

The existing modules keep their decisions: `sessions/notice.py` keeps the restart's holding of its
session's notices and the choice of which turns are acted on (`keep_of_session`, `waits`,
`held_for_restart`, `restarting`), and gives `keep` and `take` up to `ledger.py`; `sessions/command.py`
keeps what each subcommand does and gains the subcommands below; `sessions/turn.py` keeps what a turn's
hook tells and gains the stage it records through `glance.py`; `sessions/background.py` keeps how a
background session of Claude Code's is started and woken, and gives `begin` and `wake` up to the
notice agent as well as to a piece's session and a role (see The scripts).

Check by a change that users might ask for, reading only the first sentences:

- A new field in what a notice carries: `ledger.py` (and the schema). The mod reads only `id`.
- How many options a point needs at least: `point_input.py`.
- A different wording of a stage, how many piece lines show: `band.ts`; what the point's row holds: `point.ts`; the wording of any other text that bell shows: `words.ts`, and of the scripts': `words.py`.
- Which turns the mod refuses to end, or what lets one end: `hold.ts`.
- When the next point shows: `point.ts`.
- A new stage: `glance.py` produces it, `kinds.ts` names it, and `band.ts` words it. Three modules, as
  a stage is a kind of data that crosses one handoff; none of them holds another's decision, and
  the stage id is the one thing they share.
- How often points are polled or the band refreshed: `running.ts`, the one module that decides when
  things run; each feed's pause lies in `feed.ts`.
- A different way to tell a pair conversation from a piece's session: `conversation.ts`.
- How the notice agent's session is started or woken, or how its end is known: `notice_agent.py`
  (the `claude` calls by `background.py`); when bell gives it notices: `handover.ts`.
- What an end of the notice agent means for its open notices: `agent-end.ts`.

### Interface

Each handoff that reaches a part, by use. `plugins/pair/hooks/hooks.json` gains `"modules": ["./register.ts"]` beside its command hooks, which stay as they are. bell's modules are TypeScript, type-checked as the first part says, and every body returns, marked `TODO(rn@ccpm):` with its name. The comments that remain say a reason or a unit.

Handoffs of S2's sequence, with the module that answers each:

| Handoff of the sequence | Answered by |
| --- | --- |
| `/pair:up` typed (`skill.prompt`) | `conversation.calledOf`, `markUp`, then `running.start` |
| conversation's start or resume (`session.start`) | `conversation.isUp`, then `running.start` |
| bell starts the wait and the CI watch (`process.spawn`) | `feed.feeding` with `scripts.wait` and `scripts.watch` |
| a notice printed by the wait | `kinds.noticeOf`, then `handover.give` |
| notice to the notice agent (`process.run` of `sessions notice-agent give`) | `handover.give`, then `agent-end.lookAtAgent`, which calls `handover.flush` and `scripts.agentGive` |
| the notice agent's turn ended (the 1 s look at `sessions notice-agent turn`) | `agent-end.lookAtAgent`, `handover.endedOf`, then `agent-end.takeEnd` |
| a turn begins (`turn.start`) | `point.turnStarted`, `hold.begin` |
| a point to show, once the turn has ended or on the idle timer | `point.pointsOf().poll`, `point.orchestratorLineOf`, `point.rowTextOf` for its row, then the band's refresh by `band.linesOf` |
| the turn's end (`turn.complete`) | `hold.finish`, then `point.turnEnded` |
| the model ends a turn (`tool.run`) or says the send isn't the answer | `tools.endTurn` and `tools.notAnswer`, each by `hold.mayEnd` or `hold.notAnswer` |
| a turn that ends in text (`classic.Stop`) | `hold.mayEnd` |
| how each piece goes (`ui.render` of `AbovePrompt`) | `scripts.glance`, `band.linesOf`, `look.drawBand` |
| a point's row (`ui.render` of pair's `point`) | `look.drawPoint` |
| `/pair:dn`'s last step | `tools.stop` (with `scripts.agentStop`), `running.stopRunning` |
| the model runs the wait, the watch, or the notice agent's commands itself (`tool.call`) | `reserved.deniedWhy` |

#### The modules of bell, in TypeScript

`plugins/pair/hooks/kinds.ts`

```ts
// The form of what pair's scripts print and bell reads, so that no other module reads a line.
import type { EngineInterface } from "claude-code";

export type Engine = EngineInterface;

/** A notice as the sessions script printed it: bell reads its `id` and hands the line on whole. */
export type Notice = { id: string; line: string };

export type Point = {
  id: string;
  /** Null for a point of pair's own trouble, which no piece holds. */
  piece: { repository: string; branch: string } | null;
  /** The point in the user's terms, with its options, as the notice agent wrote it. */
  text: string;
  said: string[];
};

export type Stage = "working" | "settling" | "asks-you" | "restarting" | "stopped";

/** What `sessions notice-agent turn` prints: `ends` counts the turns that ended, from 0, so that
 * each end is met once. */
export type AgentTurn = {
  state: "none" | "running" | "ended" | "gone";
  ends: number;
};

/** One piece's line of the glance, its age counted in whole minutes from 0, and none for a piece that runs on no computer and asks nothing. */
export type PieceLine = {
  name: string;
  stage: Stage;
  minutesInStage: number | null;
  progress: string | null;
};

export type Read<T> = { isRead: true; value: T } | { isRead: false; line: string };

export function noticeOf(_line: string): Read<Notice> {
  throw new Error("kinds.noticeOf");
}

export function pointOf(_line: string): Read<Point> {
  throw new Error("kinds.pointOf");
}

export function pieceLinesOf(_text: string): Read<PieceLine[]> {
  throw new Error("kinds.pieceLinesOf");
}

export function agentTurnOf(_line: string): Read<AgentTurn> {
  throw new Error("kinds.agentTurnOf");
}
```

`plugins/pair/hooks/scripts.ts`

```ts
// How bell asks pair's scripts: each command line and what its output means.
import type { AgentTurn, Engine, Notice, Point, PieceLine } from "./kinds";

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
  agentTurn: () => Promise<AgentTurn>;
  /** Starts the notice agent's session where none runs, or wakes it, with the notices' lines as
   * its word; the script refuses while its turn runs, which throws. */
  agentGive: (lines: string[]) => Promise<void>;
  agentStop: () => Promise<void>;
};

export function scriptsOf(_$: Engine): Scripts {
  throw new Error("scripts.scriptsOf");
}
```

`plugins/pair/hooks/conversation.ts`

```ts
// What makes a session pair's conversation, and that it stays one across a reload and a resume.
import type { SkillPromptInput } from "claude-code";
import type { Engine } from "./kinds";

export type Called = "up" | "dn" | undefined;

export function calledOf(_skill: SkillPromptInput): Called {
  throw new Error("conversation.calledOf");
}

export async function isUp(_$: Engine): Promise<boolean> {
  throw new Error("conversation.isUp");
}

export async function markUp(_$: Engine, _isUp: boolean): Promise<void> {
  throw new Error("conversation.markUp");
}
```

`plugins/pair/hooks/feed.ts`

```ts
// How a script that runs for as long as pair's conversation is kept running, and what each of its
// lines and its ends becomes.
import type { Engine } from "./kinds";
import type { Command } from "./scripts";

// Far below what a user notices of a late notice, far above a crash loop that would spend the computer.
export const RESPAWN_MS = 2000;

export type Ended = { code: number; said: string };

export type Feed = {
  command: () => Promise<Command>;
  onLine: (line: string) => Promise<void>;
  onTrouble: (ended: Ended) => Promise<void>;
};

export type Feeding = {
  stop: () => void;
  restart: () => void;
};

export function feeding(_$: Engine, _feed: Feed): Feeding {
  throw new Error("feed.feeding");
}
```

`plugins/pair/hooks/handover.ts`

```ts
// Which notices wait for the notice agent and when they go: one word at a time, in the order they came.
import type { AgentTurn, Engine, Notice } from "./kinds";
import type { Scripts } from "./scripts";

/** Where the notice agent's session could not be started or woken, with the ids of every notice
 * that the failure leaves with no agent: those given, those held, and those sent before. */
export type Given = { isGiven: true } | { isGiven: false; why: string; leftIds: string[] };

/** What a turn that ended left: the ids sent into it, and whether its session is gone. */
export type Ended = { sentIds: string[]; isGone: boolean };

export type Handover = {
  /** Holds the notice for the next word. Nothing is sent here. */
  give: (notice: Notice) => void;
  /** Holds notices that an agent's turn left open after they were sent, and marks each retried. */
  retry: (notices: Notice[]) => void;
  /** Gives what is held as one word, only where `turn` says no turn runs; else nothing. */
  flush: (turn: AgentTurn) => Promise<Given>;
  /** The end that `turn` shows, once for each end, or undefined where none is new. */
  endedOf: (turn: AgentTurn) => Ended | undefined;
  /** The ids retried, which stay until the notice is settled, so that none is retried twice. */
  retriedIds: () => string[];
  /** True while a notice is held or sent and its turn has not ended. */
  isBusy: () => boolean;
};

export function handoverOf(_$: Engine, _scripts: Scripts): Handover {
  throw new Error("handover.handoverOf");
}
```

`plugins/pair/hooks/agent-end.ts`

```ts
// What the end of the notice agent's turn means for the notices that it left open.
import type { Ended, Handover } from "./handover";
import type { Engine } from "./kinds";
import type { Scripts } from "./scripts";

/** The look that runs on each notice and each tick of the 1 s timer while `isBusy`: asks the
 * script for the turn, takes its end once, then flushes what is held. A failure to give raises
 * each notice that is left with no agent, with one trouble point. */
export async function lookAtAgent(
  _$: Engine,
  _handover: Handover,
  _scripts: Scripts,
): Promise<void> {
  throw new Error("agent-end.lookAtAgent");
}

/** Retries each sent notice still open that was never retried, and raises as a point each that
 * was; a gone session raises each at once, with one trouble point. */
export async function takeEnd(
  _$: Engine,
  _ended: Ended,
  _handover: Handover,
  _scripts: Scripts,
): Promise<void> {
  throw new Error("agent-end.takeEnd");
}
```

`plugins/pair/hooks/point.ts`

```ts
// When the next point shows to the user, and that its line reaches the model once: one point at a time,
// only while no turn runs. The user reads the point whole in the conversation, as a system row of the
// mod's that the model never reads, and the orchestrator reads its own line.
import type { Engine, Point } from "./kinds";
import type { Scripts } from "./scripts";
import type { Words } from "./words";

/** The point's text whole, then each text the piece said in that turn under one line, in order. */
export function rowTextOf(_point: Point, _words: Words): string {
  throw new Error("point.rowTextOf");
}

export type Points = {
  /** The idle timer's and the start's ask. `again` is true at the first poll after the mod starts. Where a
   * main turn runs it asks nothing, and where `$.state` already holds the point's id as the one whose
   * line was appended it appends nothing and resolves undefined. */
  poll: (again: boolean) => Promise<Point | undefined>;
  turnStarted: () => Promise<void>;
  /** Clears the flag of a running turn, then polls once. */
  turnEnded: () => Promise<Point | undefined>;
};

export function pointsOf(_$: Engine, _scripts: Scripts): Points {
  throw new Error("point.pointsOf");
}

export function orchestratorLineOf(_point: Point): string {
  throw new Error("point.orchestratorLineOf");
}
```

`plugins/pair/hooks/tools.ts`

```ts
// The tools of bell that the orchestrator calls, and what each call does.
import type { ToolCallInput, ToolCallResult } from "claude-code";
import type { Engine } from "./kinds";

export const END_TURN = "mcp__pair__end_turn";
export const NOT_ANSWER = "mcp__pair__not_answer";
export const STOP = "mcp__pair__stop";

// The longest that /pair:dn waits for the notices that the stops make before it leaves them open for
// the next conversation.
export const STOP_WAIT_MS = 60_000;

export async function registerTools(_$: Engine): Promise<void> {
  throw new Error("tools.registerTools");
}

/** Gives `isEnd` only where `hold` lets the turn end; otherwise a result that says what to do. */
export async function endTurn(_$: Engine, _call: ToolCallInput): Promise<ToolCallResult> {
  throw new Error("tools.endTurn");
}

/** Says that the user's send isn't the answer to the open point; gives no `isEnd`, as the model
 * answers the user next. */
export async function notAnswer(_$: Engine, _call: ToolCallInput): Promise<ToolCallResult> {
  throw new Error("tools.notAnswer");
}

/** Waits for what is held or open, up to `STOP_WAIT_MS`, stops the loops, then the notice agent's
 * session by `scripts.agentStop`, and says which notices were left open. */
export async function stop(_$: Engine, _call: ToolCallInput): Promise<ToolCallResult> {
  throw new Error("tools.stop");
}
```

`plugins/pair/hooks/hold.ts`

```ts
// Which turn may not end while a point is open, and what lets it end.
import type { Engine } from "./kinds";
import type { Scripts } from "./scripts";

export type MayEnd = { mayEnd: true } | { mayEnd: false; why: string };

export type Hold = {
  /** At a main turn's start: keeps the id of the point that is open, if one is. */
  begin: () => Promise<void>;
  /** The model's word that the send isn't the answer; lets this turn end. */
  notAnswer: () => Promise<void>;
  /** Says whether the turn may end: the held point is closed, or `notAnswer` was said, or none was held. */
  mayEnd: () => Promise<MayEnd>;
  /** At the turn's end: drops what the turn held. */
  finish: () => Promise<void>;
};

export function holdOf(_$: Engine, _scripts: Scripts): Hold {
  throw new Error("hold.holdOf");
}
```

`plugins/pair/hooks/reserved.ts`

```ts
// Which commands of pair's scripts only bell runs: the wait, the CI watch, and the notice agent's.
import type { ToolCallInput } from "claude-code";

export function deniedWhy(_call: ToolCallInput): string | undefined {
  throw new Error("reserved.deniedWhy");
}
```

`plugins/pair/hooks/band.ts`

```ts
// The lines of the band over the prompt: the pieces', how many, and what each says.
import type { PieceLine } from "./kinds";
import type { Words } from "./words";

/** The most piece lines that the band draws, so that a row past the band's limits never draws nothing. */
export const MAX_PIECE_LINES = 5;

/** One line for each piece, as `MAX_PIECE_LINES` allows, then `+N more`; none of the point's. */
export function linesOf(_pieces: PieceLine[], _words: Words): string[] {
  throw new Error("band.linesOf");
}
```

`plugins/pair/hooks/look.tsx`

```ts
// How the band draws its lines, and how a point's row draws.
import type { RenderElement } from "claude-code";
import type { Engine } from "./kinds";

/** Undefined where there is no line, so that no empty row draws. */
export function drawBand(_$: Engine, _lines: string[]): RenderElement | undefined {
  throw new Error("look.drawBand");
}

/** A point's row whole, one `Text` for each line of its text, in a column. */
export function drawPoint(_text: string): RenderElement {
  throw new Error("look.drawPoint");
}
```

`plugins/pair/hooks/running.ts`

```ts
// What runs while pair's conversation is up: the loops and the timers, started and stopped together.
import type { Engine } from "./kinds";

// An idle conversation shows a point at most this long after it comes, as the user answers at the pace of reading; a turn that runs shows none, and its end polls.
export const POINT_POLL_MS = 2000;
// How late a notice reaches the notice agent after its turn has ended, or the end is met: a notice
// that needs nothing waits no longer than this, and each look runs a script, only while one is held or sent.
export const AGENT_LOOK_MS = 1000;
// How stale a piece's line may be: a stage lasts minutes, and each look runs a script.
export const BAND_MS = 5000;
// How soon a CI watch takes in a repository of a piece that started: within the minutes that the
// watch itself takes to find a failure.
export const WATCH_REPOSITORIES_MS = 60_000;

export async function start(_$: Engine): Promise<void> {
  throw new Error("running.start");
}

export async function stopRunning(_$: Engine): Promise<void> {
  throw new Error("running.stopRunning");
}
```

`plugins/pair/hooks/register.ts`

```ts
// Which event of Claude Code goes to which module of bell.
import type { Register } from "claude-code";

export const register: Register = (_on) => {
  throw new Error("register.register");
};
```

Handoffs that the mend of #279's second trial changed, followed from call to call by reading, not by
a type checker, which isn't installed here: `scriptsOf`'s `agentTurn` to `kinds.agentTurnOf`'s `AgentTurn`,
to `handover.endedOf` and `handover.flush`, whose `Ended` goes to `agent-end.takeEnd` and whose `Given`
carries `leftIds` to `scripts.raiseOpen`; `open()`'s notices to `handover.retry`; `pointsOf().poll` to
the band's refresh; `scripts.glance` to `band.linesOf` to `look.drawBand`'s
`RenderElement | undefined`; `hold.mayEnd` to `endTurn`'s result and to the `classic.Stop` answer's
`block`; `endTurn`, `notAnswer`, and `stop` over `ToolCallInput` and `ToolCallResult`.

#### The scripts of `domain/scripts`

Every handoff of the scripts is typed, as JSON is what crosses between them and bell: a
`TypedDict` for each kind of JSON that a script prints or reads, named for its schema (see The
schemas), a `NamedTuple` for each value that only Python reads (`Clock`), and `Answer` for what each script's
`main` gives. The records script already defines `Answer` and `Outside`; the shared types change
there, once, so that the sessions, points, and ci scripts take them from one place:

`plugins/pair/domain/scripts/records/command.py` gains a docstring for `Answer` and `Clock` and `SYSTEM`, beside `Outside`:

```python
Answer = tuple[int, str, str]
"""The exit code, what the script prints, and what it says, which `command_line.answer` writes."""


class Clock(NamedTuple):
    now: Callable[[], float]
    """Seconds since the epoch."""
    pause: Callable[[float], None]


SYSTEM = Clock(time.time, time.sleep)
```

`ci/command.py` drops its own `Answer`, `Clock`, and `_SYSTEM` for these, with the imports they leave
unused, and takes `SYSTEM` as its default clock. Each time that a script writes, it takes `now_ns`
from `clock.now()`, so that no case needs the real time.

New modules, each body marked `TODO(rn@ccpm):` with its name:

`plugins/pair/domain/scripts/sessions/ledger.py`

```python
"""The state of each notice on this computer: kept, handed to bell, settled with a reason, or
raised as a point, each state a folder, so that no two writers clash and a notice is never lost
between them."""

from __future__ import annotations

from typing import Literal, TypedDict, Union


class SessionTold(TypedDict):
    """A turn of a piece's session, as the notice hook tells it."""

    repository: str
    branch: str
    turn: Literal["start", "end", "clear", "restart"]


class SessionTurn(SessionTold, total=False):
    waits: bool
    message: str | None
    context_tokens: int
    large: bool
    trouble: str


class CiTold(TypedDict):
    """What the CI watch found of an open pull request."""

    repository: str
    branch: str
    pull: int
    into: str
    commit: str
    ci: Literal["failed", "passed"]


class CiFound(CiTold, total=False):
    checks: list[str]


class RoleTold(TypedDict):
    """The end of the CI agent's or the evaluator's session."""

    role: str
    session: str
    message: str | None


Told = Union[SessionTurn, CiFound, RoleTold]
"""What a keeper hands to `keep`, in the form of `notice.schema.json` less what the ledger adds."""


class Kept(TypedDict):
    id: str
    """Sorts in the order the notices came."""


class SettledAs(TypedDict, total=False):
    reason: str
    settledAt: int
    """Epoch nanoseconds."""
    point: str
    """Where a notice became a point: that point's id."""


class SessionNotice(Kept, SessionTurn, SettledAs):
    pass


class CiNotice(Kept, CiFound, SettledAs):
    pass


class RoleNotice(Kept, RoleTold, SettledAs):
    pass


Notice = Union[SessionNotice, CiNotice, RoleNotice]
"""A notice as the ledger holds it and as the sessions script prints it, one JSON line each, in the
form of `notice.schema.json`."""


def keep(data: str, told: Told, now_ns: int) -> str:
    raise NotImplementedError("ledger.keep")


def hand(data: str) -> list[Notice]:
    raise NotImplementedError("ledger.hand")


def reopen(data: str) -> int:
    raise NotImplementedError("ledger.reopen")


def open_ones(data: str) -> list[Notice]:
    raise NotImplementedError("ledger.open_ones")


def settle(data: str, notice_id: str, reason: str, now_ns: int) -> None:
    raise NotImplementedError("ledger.settle")


def raise_(data: str, notice_id: str, point_id: str) -> None:
    raise NotImplementedError("ledger.raise_")


def settled(data: str, since_ns: int | None) -> list[Notice]:
    raise NotImplementedError("ledger.settled")
```

`plugins/pair/domain/scripts/sessions/point_input.py`

```python
"""What makes a point whole, and the text that the user reads, so that no point reaches the user
without its options, its recommendation, and the grounds of it."""

from __future__ import annotations

from typing import TypedDict


class OptionInput(TypedDict):
    label: str
    leadsTo: str


class PointInput(TypedDict):
    """The notice agent's point, in the form of `point-input.schema.json`."""

    question: str
    options: list[OptionInput]
    recommendedFrom1: int
    grounds: str


def read(given: str) -> PointInput:
    raise NotImplementedError("point_input.read")


def text_of(point: PointInput) -> str:
    raise NotImplementedError("point_input.text_of")
```

`plugins/pair/domain/scripts/sessions/said.py`

```python
"""Which texts a piece's session wrote in the turn that a notice ends, as the transcript holds
them, so that a point carries all of them and no other part reads the transcript."""

from __future__ import annotations


def turn_texts(transcript_path: str, last_message: str | None) -> list[str]:
    raise NotImplementedError("said.turn_texts")
```

`plugins/pair/domain/scripts/sessions/becoming.py`

```python
"""How a notice becomes a point: the notice agent's point, or the notice as it came, with all the
turn's texts, handed to the points store and recorded in the ledger."""

from __future__ import annotations

from sessions.point_input import PointInput


def raise_agents_point(data: str, notice_id: str, point: PointInput, now_ns: int) -> str:
    raise NotImplementedError("becoming.raise_agents_point")


def raise_as_came(data: str, notice_ids: list[str], now_ns: int) -> list[str]:
    raise NotImplementedError("becoming.raise_as_came")


def raise_trouble(data: str, text: str, now_ns: int) -> str:
    raise NotImplementedError("becoming.raise_trouble")
```

`plugins/pair/domain/scripts/sessions/glance.py`

```python
"""How each piece goes, in the stage words that the band shows, from what the sessions, the points,
and the records scripts keep: a piece that runs on no computer has no session here, so its line
comes from its record in the clone of the private repository."""

from __future__ import annotations

from typing import Literal, TypedDict

Stage = Literal["working", "settling", "asks-you", "restarting", "stopped"]


class PieceLine(TypedDict):
    """One piece's line, in the form of `glance.schema.json`."""

    name: str
    stage: Stage
    minutesInStage: int | None
    """Whole minutes from 0, or None for a piece that runs on no computer and has no point."""
    progress: str | None
    """Where a piece that runs on no computer stood, with each CI failure that waits with it."""


def lines(data: str, now_ns: int) -> list[PieceLine]:
    raise NotImplementedError("glance.lines")


def stage_to(data: str, repository: str, branch: str, stage: Stage, now_ns: int) -> None:
    raise NotImplementedError("glance.stage_to")
```

`plugins/pair/domain/scripts/sessions/isolation.py`

```python
"""What every session that pair starts carries so that it cannot message the user's conversation."""

from __future__ import annotations

SETTINGS = '{"permissions":{"deny":["SendMessage","ListAgents"]}}'
"""Claude Code's `--settings` value that removes both tools, as seen in a run of 2026-12-18."""


def flags() -> tuple[str, str]:
    raise NotImplementedError("isolation.flags")
```

`plugins/pair/domain/scripts/sessions/single.py`

```python
"""That one process of a kind runs on a computer at a time, held by a file with its process's id."""

from __future__ import annotations

import contextlib
from collections.abc import Iterator

Kind = str
"""`wait` or `watch`."""


@contextlib.contextmanager
def held(data: str, kind: Kind) -> Iterator[None]:
    raise NotImplementedError("single.held")
    yield
```

`plugins/pair/domain/scripts/sessions/notice_agent.py`

```python
"""How the notice agent's session runs: started as a background session of Claude Code's, woken with
each later word once its turn has ended, and stopped with the conversation, its turn's end known by pair's Stop hook as a
role's is, so that the end comes back to no one as a notice."""

from __future__ import annotations

from typing import Any, Literal, TypedDict


class AgentTurn(TypedDict):
    """What `notice-agent turn` prints, in the form of `agent-turn.schema.json`."""

    state: Literal["none", "running", "ended", "gone"]
    ends: int
    """The turns that ended, from 0."""


def give(data: str, folder: str, word: str, claude: tuple[str, ...]) -> None:
    raise NotImplementedError("notice_agent.give")


def turn(data: str) -> AgentTurn:
    raise NotImplementedError("notice_agent.turn")


def is_agent(data: str, hook: dict[str, Any]) -> bool:
    raise NotImplementedError("notice_agent.is_agent")


def ended(data: str, hook: dict[str, Any]) -> None:
    raise NotImplementedError("notice_agent.ended")


def stop(data: str) -> None:
    raise NotImplementedError("notice_agent.stop")
```

`plugins/pair/domain/scripts/sessions/background.py` and `role.py` change, so that the three ways
that pair starts a background session of Claude Code's (a piece's, a role's, the notice agent's) share
one start and one waking. The bodies that exist move into these; `role.start` calls `begin`, and `say`
calls `wake`:

```python
class Begun(NamedTuple):
    short: str
    """Claude Code's short id of the background session."""
    session: str


def begin(folder: str, args: tuple[str, ...], word: str) -> Begun:
    raise NotImplementedError("background.begin")


def wake(folder: str, short: str, session: str, word: str) -> None:
    """Stops the session and resumes it with the word; refuses while Claude Code lists it as busy,
    and removes the copy that Claude Code starts where the session was still ending its turn."""
    raise NotImplementedError("background.wake")
```

`plugins/pair/domain/scripts/points/store.py`

```python
"""The state of each point on this computer: waiting, open, or closed, each a folder, and that
at most one is open."""

from __future__ import annotations

from typing import TypedDict


class PieceRef(TypedDict):
    repository: str
    branch: str


class NewPoint(TypedDict):
    piece: PieceRef | None
    """None for a point of pair's own trouble, which no piece holds."""
    text: str
    said: list[str]


class Point(NewPoint):
    """A point as the store holds it and as the points script prints it, in the form of
    `point.schema.json`."""

    id: str
    """Sorts in the order the points were added."""


def add(data: str, point: NewPoint, now_ns: int) -> str:
    raise NotImplementedError("store.add")


def next_(data: str, again: bool) -> Point | None:
    raise NotImplementedError("store.next_")


def close(data: str, point_id: str, answered_to: PieceRef | None, now_ns: int) -> None:
    raise NotImplementedError("store.close")


def listing(data: str) -> list[Point]:
    raise NotImplementedError("store.listing")


def opened(data: str) -> Point | None:
    raise NotImplementedError("store.opened")
```

`plugins/pair/domain/scripts/points/command.py`

```python
"""What the points script takes and gives, in `noun verb` form like `ci` and `records`."""

from __future__ import annotations

from collections.abc import Sequence
from typing import TextIO

from records.command import SYSTEM, Answer, Clock, Outside

USAGE = (
    "usage: points next [--again]\n"
    "       points open\n"
    "       points close <id>   (only a point that holds no piece)\n"
    "       points list\n"
    "Each takes pair's data folder in CLAUDE_PLUGIN_DATA.\n"
)


def main(argv: Sequence[str], given: TextIO, outside: Outside, clock: Clock = SYSTEM) -> Answer:
    raise NotImplementedError("points.command.main")
```

`plugins/pair/domain/scripts/points/__main__.py`

```python
"""points, as bell runs it to take the next point for the user:
`python3 ${CLAUDE_PLUGIN_ROOT}/domain/scripts/points next`. It runs the code of this folder, whose
`command` module says what it takes and gives."""

from __future__ import annotations

import os
import sys

# Python puts this folder first on the import path. The code imports its packages from scripts/,
# this folder's parent, so that folder takes its place.
sys.path[0] = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

from command_line import answer

from points.command import main

if __name__ == "__main__":
    answer(main)
```

`sessions/command.py` changes as below, and keeps each handler that it has. Only `_wait` needs the
clock, so `main` gives it to `_wait` and the other handlers keep their three arguments. `_SUBCOMMANDS`
gains the new `notice` and `session` keys, with `session say` taking its two forms (four arguments, or
six with `--answers <point id>`), and the `notice-agent` keys `give` (three words), `turn`, and `stop`.
`_keep` finds the hook's session by `notice_agent.is_agent` before `role.is_role` and a piece's
session, and for a `Stop` calls `notice_agent.ended` and keeps no notice. `notice.py` gives `keep` and `take` up to `ledger.py`, and
`sessions/turn.py` and `sessions/restart.py` call `glance.stage_to` at the points that the Test cases name.

```python
from __future__ import annotations

from collections.abc import Sequence
from typing import TextIO

from records.command import SYSTEM, Answer, Clock, Outside


def main(argv: Sequence[str], given: TextIO, outside: Outside, clock: Clock = SYSTEM) -> Answer:
    raise NotImplementedError("sessions.command.main")


# Changed: waits by the clock's pause, under `single.held(data, "wait")`, and prints each notice
# once with its id.
def _wait(args: list[str], given: TextIO, outside: Outside, clock: Clock) -> Answer:
    raise NotImplementedError("sessions.command._wait")


# Changed: with `--answers <point id>` it delivers, then closes that point.
def _say(args: list[str], given: TextIO, outside: Outside) -> Answer:
    raise NotImplementedError("sessions.command._say")


# New, each in the table's form (`list[str], TextIO, Outside -> Answer`):
def _reopen(args: list[str], given: TextIO, outside: Outside) -> Answer:
    raise NotImplementedError("sessions.command._reopen")


def _list(args: list[str], given: TextIO, outside: Outside) -> Answer:
    raise NotImplementedError("sessions.command._list")


def _settle(args: list[str], given: TextIO, outside: Outside) -> Answer:
    raise NotImplementedError("sessions.command._settle")


def _raise(args: list[str], given: TextIO, outside: Outside) -> Answer:
    raise NotImplementedError("sessions.command._raise")


def _raise_open(args: list[str], given: TextIO, outside: Outside) -> Answer:
    raise NotImplementedError("sessions.command._raise_open")


def _trouble(args: list[str], given: TextIO, outside: Outside) -> Answer:
    raise NotImplementedError("sessions.command._trouble")


def _settled(args: list[str], given: TextIO, outside: Outside) -> Answer:
    raise NotImplementedError("sessions.command._settled")


def _glance(args: list[str], given: TextIO, outside: Outside) -> Answer:
    raise NotImplementedError("sessions.command._glance")


def _agent_give(args: list[str], given: TextIO, outside: Outside) -> Answer:
    raise NotImplementedError("sessions.command._agent_give")


def _agent_turn(args: list[str], given: TextIO, outside: Outside) -> Answer:
    raise NotImplementedError("sessions.command._agent_turn")


def _agent_stop(args: list[str], given: TextIO, outside: Outside) -> Answer:
    raise NotImplementedError("sessions.command._agent_stop")
```

`points/__main__.py` is the one entry, as `ci/__main__.py` is; `points/store.py` is the points script's
one file of state. The points script has no `add` command, so that a point comes only from the
sessions script.

Commands that change, in `noun verb` form, each taking pair's data folder in `CLAUDE_PLUGIN_DATA`.
Exit 0 did it, 1 refused with what to mend, 2 a rerun does no more.

| Command | Takes | Gives | Refuses (exit 1) |
| --- | --- | --- | --- |
| `sessions notice wait` (changed) | | each kept notice as a JSON line with its `id`, moved to handed; ends once it printed one or more | a live wait on this computer already runs |
| `sessions notice reopen` | | the count moved from handed to kept | |
| `sessions notice list` | | each open notice, one JSON line | |
| `sessions notice settle <id>` | the reason on stdin | | the id is unknown or not open; the reason is empty |
| `sessions notice raise <id>` | the point's JSON on stdin, `point-input.schema.json` | the point's id | the id is not open; the form isn't met, saying which field |
| `sessions notice raise-open <id>...` | | the ids of the points | |
| `sessions notice trouble` | the text on stdin | the point's id | the text is empty |
| `sessions notice settled [--since <epoch ns>]` | | each settled notice with its reason | |
| `sessions notice keep` (changed) | the hook's input | | writes the ledger, gives each notice an `id` |
| `sessions session say <repository> <branch> [--answers <point id>]` (changed) | the word on stdin | | the point isn't open, or isn't this piece's: the word is not delivered |
| `sessions session glance` | | `PieceLine` JSON lines | |
| `sessions session start`, `sessions role start <role> <folder> <owner>/<repository> <branch>` (changed) | | | none new; each starts its session with `isolation.flags()`, through `background.begin` where it runs as a background session |
| `sessions notice-agent give <folder>` (`<folder>`: the conversation's working folder, from `$.session.cwd()`) | the notices' JSON lines on stdin, which `_agent_give` gives after the lines `pair's folder: <path>` and `data folder: <path>` as the word | `started` or `woken` | the word is empty; the session's turn runs: give again once `notice-agent turn` says `ended` (exit 1); Claude Code didn't start or resume it (exit 2) |
| `sessions notice-agent turn` | | one JSON line, `agent-turn.schema.json` | |
| `sessions notice-agent stop` | | | |
| `points next [--again]` | | the oldest waiting point as one JSON line, or nothing | |
| `points open` | | the open point as one JSON line, or nothing | |
| `points close <id>` | | | the point isn't open, or holds a piece |
| `points list` | | the open point and the waiting ones, one JSON line each | |
| `ci pulls watch` (changed) | | | a live watch on this computer already runs; hands each finding to `ledger.keep` |

`raise-open` raises, as it came, each listed id still open, with the notice's own message and the
turn's texts, and leaves an id that is not open as it is.

Records that change, all in pair's data folder, on this computer alone:

- `notices/<state>/<id>.json` for `kept`, `handed`, `settled`, and `raised`, replacing the flat
  `notices/*.json` of `notice.py`. A flat file left by an earlier pair is read as kept, with its filename
  as its id. A settled notice carries `reason` and `settledAt`, a raised one the `point` id.
- `points/<state>/<id>.json` for `waiting`, `open`, and `closed`. A point carries `piece` (or null),
  `text`, `said`, and, once closed, `closedAt`.
- `stages/<owner>/<repository>/<branch>.json`: `{ stage, since }`, `since` in epoch nanoseconds, written by
  `glance.stage_to` and kept as it is where the stage does not change.
- `locks/<kind>.pid` for `wait` and `watch`.
- `notice-agent.json`: `{ id, session, folder, isRunning, ends }`, `id` Claude Code's short id and `session`
  its session id, written by `give` (`isRunning` true), by the Stop hook (`isRunning` false, `ends`
  counted up), and removed by `stop` or by a `give` that finds the session gone. A piece's
  session and a role's keep their own records, as they do.
- Schemas added to `domain/schemas/`: the five under The schemas (the notice agent's turn is new). No record of the private repository changes, so the data compatibility check
  needs only the notices and points folders.

The orchestrator's steps that change (`domain/orchestrator.md`, written by task 014):

- `/pair:up`: steps 4 and 5 (the wait and the CI watch) go, as bell runs them. A step says that
  bell starts with `/pair:up` and that the model never runs either.
- The notice steps (a session's notice, the CI watch's, a role's, the CI agent's result, what a piece
  hands over) move to the notice agent's part, as the agent now settles them. The orchestrator keeps
  the user's words, a piece's start, and the end of a piece.
- A new step on a point: the orchestrator reads the user line that names the point's id. Where the
  user's send answers it, it gives the answer word for word by `session say ... --answers <id>`, then
  ends the turn by `mcp__pair__end_turn` if nothing is left to tell. Where the send is something
  else, it calls `mcp__pair__not_answer` first, then answers that, and the point stays open. A turn
  that has neither is sent back by bell with that reason (see A point never stays open by the
  model's silence).
- A new step on what was settled: on the user's asking, `sessions notice settled`.
- `/pair:dn`: after the sessions stop, the last step is `mcp__pair__stop`.
- The Output section loses the rule that a point is put once and the wait is held, which the scripts
  hold now.

#### The schemas

Each lies in `plugins/pair/domain/schemas/`, beside `piece.schema.json`, in the form of the schemas there. They parse as JSON; no JSON Schema validator is installed here, so a sample's pass was not run.

`plugins/pair/domain/schemas/notice.schema.json`

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "a notice",
  "description": "What the sessions script prints, one JSON line each, for each event of a piece, of the CI watch, or of a role that pair's conversation may have to act on, and what the notice agent reads. bell reads its id alone and hands the line on whole, so that a field added here changes the ledger and this schema, not the mod. A notice is kept, handed to bell, settled with a reason, or raised as a point, which the folder of the ledger it lies in says, and which the fields reason, settledAt, and point show once it leaves the first two.",
  "oneOf": [
    {
      "description": "A turn of a piece's session, as the notice hook tells it.",
      "type": "object",
      "required": ["id", "repository", "branch", "turn"],
      "additionalProperties": false,
      "properties": {
        "id": { "$ref": "#/definitions/id" },
        "repository": { "type": "string", "minLength": 1 },
        "branch": { "type": "string", "minLength": 1 },
        "turn": { "enum": ["start", "end", "clear", "restart"] },
        "waits": {
          "description": "Whether the turn ended with the session waiting on its user, which only a turn's end carries.",
          "type": "boolean"
        },
        "message": { "type": ["string", "null"] },
        "context_tokens": { "type": "integer", "minimum": 0 },
        "large": { "type": "boolean" },
        "trouble": {
          "description": "What stopped the piece, where something did.",
          "type": "string",
          "minLength": 1
        },
        "reason": { "$ref": "#/definitions/reason" },
        "settledAt": { "$ref": "#/definitions/settledAt" },
        "point": { "$ref": "#/definitions/point" }
      }
    },
    {
      "description": "What the CI watch found of an open pull request: a failure of its checks, or a pull request into a failing branch whose checks all passed.",
      "type": "object",
      "required": ["id", "repository", "branch", "pull", "into", "commit", "ci"],
      "additionalProperties": false,
      "properties": {
        "id": { "$ref": "#/definitions/id" },
        "repository": { "type": "string", "minLength": 1 },
        "branch": { "type": "string", "minLength": 1 },
        "pull": { "type": "integer", "minimum": 1 },
        "into": { "type": "string", "minLength": 1 },
        "commit": { "type": "string", "minLength": 1 },
        "ci": { "enum": ["failed", "passed"] },
        "checks": {
          "description": "The names of the failed checks, which only a failure carries.",
          "type": "array",
          "items": { "type": "string", "minLength": 1 }
        },
        "reason": { "$ref": "#/definitions/reason" },
        "settledAt": { "$ref": "#/definitions/settledAt" },
        "point": { "$ref": "#/definitions/point" }
      }
    },
    {
      "description": "The end of the CI agent's or the evaluator's session, with its last message and the piece it serves.",
      "type": "object",
      "required": ["id", "role", "repository", "branch", "session", "message"],
      "additionalProperties": false,
      "properties": {
        "id": { "$ref": "#/definitions/id" },
        "role": { "type": "string", "minLength": 1 },
        "repository": { "type": "string", "minLength": 1 },
        "branch": { "type": "string", "minLength": 1 },
        "session": { "type": "string", "minLength": 1 },
        "message": { "type": ["string", "null"] },
        "reason": { "$ref": "#/definitions/reason" },
        "settledAt": { "$ref": "#/definitions/settledAt" },
        "point": { "$ref": "#/definitions/point" }
      }
    }
  ],
  "definitions": {
    "id": {
      "description": "Sorts in the order the notices came.",
      "type": "string",
      "minLength": 1
    },
    "reason": {
      "description": "Why the notice agent settled it by the user's values, which the user reads on asking what was settled.",
      "type": "string",
      "minLength": 1
    },
    "settledAt": {
      "description": "When it was settled, in epoch nanoseconds.",
      "type": "integer",
      "minimum": 0
    },
    "point": {
      "description": "The id of the point that the notice became.",
      "type": "string",
      "minLength": 1
    }
  }
}
```

`plugins/pair/domain/schemas/point-input.schema.json`

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "the notice agent's point",
  "description": "What the notice agent gives `sessions notice raise` for a notice that needs the user. The script composes the text that the user reads from it, and refuses a point without options, without a recommendation, or without grounds, so that none reaches the user cut short.",
  "type": "object",
  "required": ["question", "options", "recommendedFrom1", "grounds"],
  "additionalProperties": false,
  "properties": {
    "question": {
      "description": "One question in the user's terms.",
      "type": "string",
      "minLength": 1
    },
    "options": {
      "description": "Each way the user may answer, two at least.",
      "type": "array",
      "minItems": 2,
      "items": {
        "type": "object",
        "required": ["label", "leadsTo"],
        "additionalProperties": false,
        "properties": {
          "label": { "type": "string", "minLength": 1 },
          "leadsTo": {
            "description": "What follows if the user takes it.",
            "type": "string",
            "minLength": 1
          }
        }
      }
    },
    "recommendedFrom1": {
      "description": "The option that the agent recommends, counted from 1, so that it lies between 1 and the number of options, which the script checks.",
      "type": "integer",
      "minimum": 1
    },
    "grounds": {
      "description": "Why that option, in the user's terms.",
      "type": "string",
      "minLength": 1
    }
  }
}
```

`plugins/pair/domain/schemas/point.schema.json`

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "a point",
  "description": "What the points script prints, one JSON line each, for a question that needs the user, and what bell shows them, whole in the conversation: at most one point is open on a computer, and the next waits until the user's answer reaches its piece. It holds what the user reads whole, so that no part of it is cut short on its way.",
  "type": "object",
  "required": ["id", "piece", "text", "said"],
  "additionalProperties": false,
  "properties": {
    "id": {
      "description": "Sorts in the order the points were added.",
      "type": "string",
      "minLength": 1
    },
    "piece": {
      "description": "The piece whose session the user's answer goes to, or null for a point of pair's own trouble, which no piece holds and which the user only acknowledges.",
      "oneOf": [
        { "type": "null" },
        {
          "type": "object",
          "required": ["repository", "branch"],
          "additionalProperties": false,
          "properties": {
            "repository": { "type": "string", "minLength": 1 },
            "branch": { "type": "string", "minLength": 1 }
          }
        }
      ]
    },
    "text": {
      "description": "The point in the user's terms, with its options and the recommendation, as the sessions script composed it from the notice agent's form.",
      "type": "string",
      "minLength": 1
    },
    "said": {
      "description": "Each text that the piece's session wrote in the turn that the point comes of, in order and whole.",
      "type": "array",
      "items": { "type": "string" }
    },
    "closedAt": {
      "description": "When the point closed, in epoch nanoseconds, which only a closed point's file carries.",
      "type": "integer",
      "minimum": 0
    }
  }
}
```

`plugins/pair/domain/schemas/glance.schema.json`

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "a piece's line of the glance",
  "description": "What `sessions session glance` prints, one JSON line for each piece that runs on this computer and each piece that runs on no computer, which bell shows as a progress line above the prompt.",
  "type": "object",
  "required": ["name", "stage", "minutesInStage", "progress"],
  "additionalProperties": false,
  "properties": {
    "name": {
      "description": "The piece's branch, as the user knows it.",
      "type": "string",
      "minLength": 1
    },
    "stage": {
      "description": "asks-you where a point of the piece waits or is open, whatever else it does; otherwise working, settling (its turn ended and waits), restarting, or stopped, which a piece that runs on no computer shows until the user says to start it again.",
      "enum": ["working", "settling", "asks-you", "restarting", "stopped"]
    },
    "minutesInStage": {
      "description": "Whole minutes from 0 since the piece entered the stage, or null for a piece that runs on no computer and has no point, as no stage clock runs for it.",
      "type": ["integer", "null"],
      "minimum": 0
    },
    "progress": {
      "description": "Where a piece that runs on no computer stood, with each CI failure that waits with it, as its record says; null for a piece that runs on this computer, and for a record with none noted.",
      "type": ["string", "null"],
      "minLength": 1
    }
  }
}
```

`plugins/pair/domain/schemas/agent-turn.schema.json`

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "title": "the notice agent's turn",
  "description": "What `sessions notice-agent turn` prints, one JSON line, so that bell knows when it may give the notice agent a word and when a turn of it has ended.",
  "type": "object",
  "required": ["state", "ends"],
  "additionalProperties": false,
  "properties": {
    "state": {
      "description": "none: no session of the notice agent is recorded. running: a turn runs, or ended with work in flight that wakes it. ended: the last turn ended. gone: the record holds a session that Claude Code's list no longer has.",
      "enum": ["none", "running", "ended", "gone"]
    },
    "ends": {
      "description": "How many turns have ended, from 0, so that bell meets each end once.",
      "type": "integer",
      "minimum": 0
    }
  }
}
```

No field of the four schemas before it was only the old way's: a point's `said` and `piece` serve the
point's row and the orchestrator's line as they served the old row and the orchestrator's line.

#### Handoffs that leave the product

Each is carried by one module, so that a test can put a double in its place: pair's scripts, and
through them the notice agent's session, by `scripts.ts` (`$.process.run`, `$.process.spawn`; the
`claude` calls lie in the sessions script, whose test double is `outside_double.py`), the user's
conversation by `point.ts` (`$.session.append`), the screen by `look.tsx` (`ui.render`), and the state
kept with the conversation by `conversation.ts` and `point.ts` (`$.state`). bell calls neither
`$.agent.spawn`, `$.agent.register`, nor `$.session.send`.

### Prompt

The notice agent has two files. Its entry, `plugins/pair/agents/notice-agent.md`, as the evaluator's
and the CI agent's are, with the front matter below and a body that points to the part. The part, with
its steps left empty:

```markdown
---
name: notice-agent
description: pair's own, started by pair's sessions script with notices: settles each by the user's values or raises it as a point in their terms, and ends its turn once none is open.
tools: Read, Bash, Grep, Glob
disallowedTools: SendMessage
model: sonnet
background: true
---

pair's folder is `${CLAUDE_PLUGIN_ROOT}`. Your part is in `${CLAUDE_PLUGIN_ROOT}/domain/notice-agent.md`: read it whole with the Read tool first, then carry it out with what you're given.
```

`model: sonnet` is the steering's decision, and `permissionMode` goes by the start's flag, as the
second trial passed it.

Its part, the role's Takes, Gives, and Steps, is `plugins/pair/domain/notice-agent.md`. Its Gives take `records piece list` and `records piece note` for a piece's `progress`, under the records script's rules for writing the private repository.

### Gaps

- P1.7, kinds of point: pair's own trouble (a line of the wait that can't be read, a script that
  ends with an error, an agent that failed, a point line the engine refused) is a point that no notice
  carries. The architecture's Notice and Point concepts have none. The design recommends adding it to
  the Point concept, as it raises it through `notice trouble`.
- P6.1, the CI watch's repositories: the architecture says the watch takes the open pull requests of
  the pieces' repositories but not who tells it which. The design has bell ask `records piece list`
  each 60 s and start the watch again where the set changed; a repository whose piece ended is dropped.
- P4.2, `/pair:dn` and the notice agent: the architecture says the notice agent's work is stopped
  last, but not for how long a notice may be waited for. The design bounds it at 60 s and says in the
  tool's result which notices were left open.
- P1.2, the open point's place: the user revoked on 2026-12-19 the point over the prompt, so it
  shows in the conversation as a system row `pair.point` and stays last because nothing else
  enters the conversation until the user answers. That the engine draws the named row whole by the
  mod's `ui.render`, and that a long point with what the piece said draws whole there, is read in the
  files (`reference.md:271`), not seen in a run: the user's try confirms it.
- P1.7, the notice agent's end: that pair's Stop hook runs in the `claude --bg` session of the notice
  agent as it does in a role's, and that the turn's `background_tasks` and `session_crons` fields tell
  there as they do there, are read in the code of `role.py`, not seen in a run: the user's second trial
  loaded the plugin by `--plugin-dir` and saw the notices done, not the hook's record. If the hook
  doesn't run, `turn` says `running` for ever and bell sends nothing again; the stop's wait then ends
  at 60 s, and the open notices stay for the next conversation.
- P1.7, the turn's hold: that `classic.Stop` is raised for a mod with no settings hook, and that
  its `{ block }` sends the model back for a turn that ended in text, are read in the types
  (`claude-code.d.ts:1892-1895, 1936-1945`), not seen in a run. A turn that `isEnd` ends can't be sent
  back (`claude-code.d.ts:20922-20927`), so `endTurn` refuses it before the end; the two places leave
  no turn that ends held, if both hold. The mod API gives no other way to end a turn.
- P1.9, the band: no number in the files bounds the band's tree, so five piece lines and `+N more`
  is a first value.
- P1.7, the tool that ends a turn: that a `tool.run` answer's `isEnd` ends the turn was read in the
  prototype's code and the files, not seen in a run; if the turn still ends with a reply asked for,
  the architecture's way fails there.
- P1.7, the tool's listing: the tools are registered at `/pair:up`, not at `session.start`, so a
  piece's session has none. The files say the engine asks for the tool list again when the tools'
  names change (`reference.md:488`), not that a turn already begun lists the new tool; the orchestrator
  calls them only after a point, many requests later.
- Test strategy, where the mod's tests lie: `claude plugin test` runs a plugin's `*.test.ts` files
  (`reference.md:139`) and the architecture places tests under `dev/pair/tests/`; whether the command
  takes a folder apart from the plugin is not tried, and `dev/checks/claude-code` pins 2.1.334 while
  this API is of 2.1.352. Not tried: whether 2.1.334 has the kit's `mock.clock`. The steering's
  decision covers the outcome: where the kit can't run `dev/pair/tests/mod/`, the cases move to
  spot's bun form with an engine double, and `claude-code/testing` in each file becomes `bun:test`;
  the titles and the Given, When, and Then stay.
- The `skill.prompt` name of a plugin's skill (`up`, or `pair:up`) isn't stated
  (`claude-code.d.ts:18921-18990`); `calledOf` takes `pluginName === "pair"` and a `skill` that is `up`
  or `pair:up`, and the first try shows which.

## Test cases

The product holds prompts, so the user's one try at the end of development is its whole-product test,
and its cases lie below. Every other case is a test file under `dev/pair/tests/`, with its Given,
When, and Then in its title (TypeScript) or its docstring (Python), written as a body that waits as a pytest skip (Python) or a return (TypeScript), marked `TODO(rn@ccpm):`, so that the first task of development fills each from what it states. This part lists no case
twice: the files hold them.

### E2E cases

The user's one try, run on the finished work, with several pieces under way. Each key result is a
trouble of #279 that must not show, named by what the user gets and by the opportunity of the steering
that it supports. The user watches the conversation, the lines over the prompt, and the task list.

- **E1, no line of pair's own work in the conversation.** Supports: each end of the wait for notices
  leaves a line in the conversation, during the exchange too. Given three pieces under way and the
  user in an exchange with pair; when notices arrive meanwhile, such as a piece's turn end and a CI
  result; then the conversation holds only the user's lines and pair's answers to them: no `pair:`
  line, no line at the end of a wait, no "Waiting for background agent" line after a turn while the
  notice agent runs, and none during the exchange.
- **E2, a piece's question reaches the user only as a point.** Supports: a piece's session sends its
  question straight to the user's conversation. Given a piece whose session wants the user's word;
  when its turn ends with the question; then the question shows only as a point, and the piece's
  session has no `SendMessage` to the conversation, whether started under herdr or `claude --bg`.
- **E3, one point at a time.** Supports: more points come while one waits on the user's answer. Given
  two pieces that need the user within seconds; when the first point shows and the user has not
  answered; then no second point shows, in any form, until the user's answer has reached its piece,
  and then the second shows.
- **E4, what pair settled is not told, and is told on asking.** Supports: pair tells the user what it
  settled for them. Given a notice that needs nothing of the user; when it arrives; then no line and
  no point shows and the piece goes on; and when the user asks what pair settled, the answer lists
  each with its reason.
- **E5, a point that stays in sight and complete.** Supports: a point reaches pair cut short, without the
  question's options. Given a piece's long turn that ends needing the user; when its point shows;
  then it shows in the conversation as a row of its own, with the question, its options (two or
  more, each with what it leads to), and the recommendation with its grounds, uncut, and the texts the piece
  wrote in the turn, whole; the orchestrator holds every text; no other point and no work of pair's
  enters the conversation until the user answers, so the point stays the last thing in it, also while
  they talk of something else; and over the prompt only the piece's line shows, reading as waiting for
  the user's answer.
- **E6, progress and background work off the talk, and the pieces go on.** Supports: the solution's
  assumptions that the notice agent's work shows nothing in the conversation and that the pieces go on
  while the user is away. Given pieces under way and the user away for some minutes; when they
  return; then each piece's progress shows as a line of branch, stage, and age over the prompt,
  none of it in the conversation, the notice agent, a session of its own, shows nothing there (neither
  its name, its commands, nor its results), and the pieces went on with no word of the user.

### Integration cases

None. The Test strategy names no integration testing. The wiring cases of `register.ts` stand at
the one interface that joins the modules.

### Unit cases

Where two cases would test one branch for one requirement, one stays: the refusal of a second wait
or watch lies in `single.py`'s cases alone, and the command cases of the wait and the watch show only
that each holds the lock while it runs; the crash loop and the empty end of `feed.ts` are one case,
the pause after an end that brought nothing; the stage that a turn's hook records is a case of
`turn.py` for each transition, and `glance.py`'s cases only read and write the stage file and the records of the pieces that run on no computer.

| Interface | Test file | Cases |
| --- | --- | --- |
| `hooks/kinds.ts` | `dev/pair/tests/mod/kinds.test.ts` | 13 |
| `hooks/scripts.ts` | `dev/pair/tests/mod/scripts.test.ts` | 17 |
| `hooks/conversation.ts` | `dev/pair/tests/mod/conversation.test.ts` | 7 |
| `hooks/feed.ts` | `dev/pair/tests/mod/feed.test.ts` | 7 |
| `hooks/handover.ts` | `dev/pair/tests/mod/handover.test.ts` | 9 |
| `hooks/agent-end.ts` | `dev/pair/tests/mod/agent-end.test.ts` | 7 |
| `hooks/point.ts` | `dev/pair/tests/mod/point.test.ts` | 9 |
| `hooks/hold.ts` | `dev/pair/tests/mod/hold.test.ts` | 7 |
| `hooks/tools.ts` | `dev/pair/tests/mod/tools.test.ts` | 9 |
| `hooks/reserved.ts` | `dev/pair/tests/mod/reserved.test.ts` | 5 |
| `hooks/band.ts` | `dev/pair/tests/mod/band.test.ts` | 11 |
| `hooks/words.ts` | `dev/pair/tests/hooks/words.test.ts` | 4 |
| `hooks/look.tsx` | `dev/pair/tests/mod/look.test.ts` | 2 |
| `hooks/running.ts` | `dev/pair/tests/mod/running.test.ts` | 13 |
| `hooks/register.ts` | `dev/pair/tests/mod/register.test.ts` | 12 |
| `sessions/ledger.py` | `dev/pair/tests/unit/test_pair_sessions_ledger.py` | 12 |
| `sessions/point_input.py` | `dev/pair/tests/unit/test_pair_sessions_point_input.py` | 5 |
| `sessions/said.py` | `dev/pair/tests/unit/test_pair_sessions_said.py` | 5 |
| `sessions/becoming.py` | `dev/pair/tests/unit/test_pair_sessions_becoming.py` | 5 |
| `words.py` | `dev/pair/tests/unit/test_pair_words.py` | 5 |
| `sessions/glance.py` | `dev/pair/tests/unit/test_pair_sessions_glance.py` | 11 |
| `sessions/isolation.py` | `dev/pair/tests/unit/test_pair_sessions_isolation.py` | 1 |
| `sessions/single.py` | `dev/pair/tests/unit/test_pair_sessions_single.py` | 5 |
| `sessions/notice_agent.py` | `dev/pair/tests/unit/test_pair_sessions_notice_agent.py` | 9 |
| `sessions/turn.py` | `dev/pair/tests/unit/test_pair_sessions_turn.py` | 6 |
| `sessions/restart.py` | `dev/pair/tests/unit/test_pair_sessions_restart_stage.py` | 2 |
| `sessions/command.py` | `dev/pair/tests/unit/test_pair_sessions_command.py` | 25 |
| `points/store.py` | `dev/pair/tests/unit/test_pair_points_store.py` | 13 |
| `points/command.py` | `dev/pair/tests/unit/test_pair_points_command.py` | 8 |
| `ci/command.py` | `dev/pair/tests/unit/test_pair_ci_watch.py` | 1 |

In all, 231 cases (126 of bell, 105 of the scripts).

The existing cases of `notice.py` and of `restart.py` stay where they are; `test_pair_sessions_restart_stage.py`
adds only the stage that a restart records.

What changes against the cases of the old way, which task 026 changes in `dev/pair/tests/`. Each
case keeps its Given, When, and Then in the title or the docstring:

- Gone with the old way: `notice-agent.test.ts` whole (the registered definition and its task), the cases
  of `report.test.ts` that raise `agent.report` of another type and take the report as consumed, the
  cases of `handover.test.ts` that spawn by `subagentType` and send by `$.session.send` (a late spawn
  answer, a send for each held notice), the cases of `point.test.ts` and `look.test.ts` that append and
  draw a named system row `pair.point`, and the `register.test.ts` cases of `agent.report` and of the
  `ui.render` of `point`. `scripts.ts` and `running.ts` keep no case that registers an agent.
- `handover.test.ts`: a notice given is held and sent nowhere until the look; the look that finds no
  turn running gives all that is held as one word, in the order it came; a look that finds a turn
  running gives nothing, and the notices stay held; a notice that comes while the turn runs goes at
  the first look after its end; a failed give returns each notice that is left with no agent in
  `leftIds`, held ones included; `retry` holds the notices and keeps them retried until settled;
  `endedOf` gives the ids sent into a turn once for each end and nothing for the same `ends` again;
  `isBusy` is true from the first held notice until the end that follows its send.
- `agent-end.test.ts`: an end that left no sent notice open does nothing; one that left an open sent
  notice not yet retried retries it; one that left a retried notice open raises it as a point and
  leaves the notices that are settled; a `gone` session raises each open sent notice at once with one
  trouble point and the next give starts again; a script that fails while the end is taken raises one
  trouble point; a give that fails raises `leftIds` and one trouble point.
- `point.test.ts`: a point appends one unnamed user line, then one system row named `pair.point` holding the text and the said texts whole; the point's id is kept in
  `$.state` with `lasts: "transcript"`; a state that holds the point's id appends nothing (a reload);
  none while a turn runs, none for a second point while one is open, and a refused append asks `--again`.
- `band.test.ts`: the pieces' lines alone, at most five, then the `+N more` line. The user's language
  words every stage and every age, and the asking piece comes first.
- `look.test.ts`: the band's lines draw as one text each in a column, none where there are none.
- `register.test.ts`: the band holds the piece's line and none of the point's while a point is open;
  `ui.render` of pair's `point` draws every line of the row's text whole.
- `running.test.ts`: no agent is registered at the start; the look at the agent runs each
  `AGENT_LOOK_MS` only while `isBusy`, and a poll that shows a point refreshes the band at once.
- `tools.test.ts`: `stop` stops the notice agent's session after the loops, and says which notices
  were left open.
- `reserved.test.ts`: the model's `sessions notice-agent give`, `turn`, and `stop` are denied.
- `test_pair_sessions_notice_agent.py`: the first give starts `claude --bg --agent pair:notice-agent`
  with `isolation.flags()` and `--permission-mode bypassPermissions` and records the session; a later
  give while the turn has ended stops and resumes it with the word; a give while the turn runs is
  refused and changes nothing; the Stop hook's end records `ends` and `said` and keeps no notice, so
  no end comes back; an end with work in flight is no end; `turn` says none, running, ended, and gone
  by the record and Claude Code's list; `stop` removes the session and the record; a give that finds
  the session gone starts a new one.
- `test_pair_sessions_command.py`: `give`, `turn`, and `stop` through `main` with their exit codes, and
  `notice keep` of a notice agent's Stop hook keeps nothing in the ledger.

#### The troubles of #279, and the cases that stop each

| Trouble | Cases that show it stopped |
| --- | --- |
| Each end of the wait leaves a line, during the exchange too | `register.test.ts`: a notice leaves no row, no prompt, no notification, and a piece's session starts nothing; `running.test.ts`: the wait is bell's, and no agent of the conversation is started; `handover.test.ts` and `test_pair_sessions_notice_agent.py`: the notice agent is a session of the script's, started by `claude --bg`, and its end keeps no notice; `reserved.test.ts`: the model can't run the wait or the notice agent's commands |
| A piece's session sends its question straight to the user | `test_pair_sessions_isolation.py` and the starts in `test_pair_sessions_command.py`: each way a session starts denies `SendMessage` and `ListAgents`, the roles too |
| More points come while one waits | `test_pair_points_store.py`: at most one open; `point.test.ts`: no second line while one is open, none while a turn runs, and none for a point whose id the conversation's state already holds (a reload); `test_pair_sessions_command.py`: the point closes only when its answer is delivered; `hold.test.ts`, `tools.test.ts`, and `register.test.ts`: a turn that begins with a point open ends only once it is closed or the model said the send isn't its answer, so that no point stays open and none is stuck |
| pair tells what it settled for the user | `agent-end.test.ts` and `handover.test.ts`: a settled notice leaves no row and no line, and a sent notice still open is retried once before it is a point; `test_pair_sessions_ledger.py` and `test_pair_sessions_command.py`: the reason is kept and listed on asking |
| A point reaches the user cut short | `test_pair_sessions_point_input.py`: no point without options, recommendation, and grounds; `test_pair_sessions_said.py`: every text of the turn; `point.test.ts`: the orchestrator's line and the row hold the text and the texts whole; `register.test.ts`: the row draws every line whole, and the band holds none of the point |

### Properties

None. The Test strategy names no property-based testing.

### Trace

None. The Test strategy names no traceability.

### Gaps

- Test strategy, where the cases wait: the case files don't call the skeleton, as `plugins/pair/` holds
  no skeleton yet and a case that imports a file that isn't there would fail the type check of every
  push; each body waits by its own `pytest.skip` or return marked `TODO(rn@ccpm):`, naming its case. The first task of
  development writes the skeleton files and fills each body to call its interface, and so no
  case here shows the interface's types fit a case's input until then.
- P1.2: no case can show that the point's row stays last in the conversation, nor that the engine draws it whole,
  as the kit draws no screen (`claude-code.d.ts:31-55`: "never a surface's paint"); E5 alone shows it.
- P1.7: no case can show that the notice agent's `claude --bg` session shows nothing in the
  conversation, nor that an unnamed `user` row is drawn or not; the cases double `claude` and the kit
  has no agent run. E6 and E1 show them.
- S2: no case can show that the real `session.start` of a piece's session finds no mark, as the kit
  raises its own; the case builds the session by the engine's hooks and raises `session.start` itself.
- Test strategy, Contract testing: the mod's doubles (hooks beneath the plugin) answer as the types
  say, not as recorded runs of the engine, as no run is recorded yet. The `claude` calls of
  `notice_agent.py` are doubled as `claude-code-2.1.346.json` records `--bg` and `--resume --bg`, a
  version before 2.1.352; the record holds no start with `--agent` and `--permission-mode`, which the
  user's second trial saw but nobody recorded.
- Test strategy, where the mod's cases run: the 126 mod cases were not run here, as `claude plugin
  test` is Claude Code; their bodies wait marked `TODO(rn@ccpm):` by construction, and whether the kit finds the folder
  is the Skeleton's gap on where the tests lie.
