# dog architecture strategy

[The product vision](PRODUCT.md) holds the user stories that these choices bring about.

## Solution strategy

### Core strategy

- dog follows [the plugin
  guide](https://github.com/lovaizu/ccpm/blob/main/.claude/rules/plugin-development.md), so that
  its parts take the shape that a developer knows from ccpm's other plugins of roles.
- rn makes each piece, as [its own architecture
  strategy](https://github.com/lovaizu/ccpm/blob/main/plugins/rn/ARCHITECTURE.md) says, and
  dog only readies, keeps, and joins what lies around the piece, so that a piece goes as well with
  dog as with rn alone.
- Each piece runs in a session and a worktree of its own, so that pieces go on at once and the user
  talks with each piece's rn themselves. Here dog departs from the guide, whose
  [A plugin that uses
  another](https://github.com/lovaizu/ccpm/blob/main/.claude/rules/plugin-development.md#a-plugin-that-uses-another)
  has the orchestrator run the other plugin in the orchestrator's own conversation.
- What the user said once and where each piece stands lie in a private GitHub repository of the
  user's, so that each of their computers goes on from the same records and no one else reads them.
- Each script exits with 1 where it refuses a request, and with 2 where a step couldn't run, so
  that whoever ran it knows who can clear it and takes nothing as done that wasn't.

### Concept model

![dog's terms: a piece of work, where it runs, and what holds for it](images/concepts-piece.svg)

- Private repository: the user's own repository on GitHub, where dog keeps its records.
- Value: one thing that the user values in their work, in their own words.
- Evaluation: one thing that the user checks before they merge every piece, or one piece alone.
- Arrangement: one sentence on how the work goes in every piece, or in one piece alone.
- Piece of work: one request of the user's that rn carries out, and how far it got.
- Issue: a request on GitHub that a Piece of work answers.
- Repository: a GitHub repository that a Piece of work changes.
- Session: the Claude Code conversation where the user talks with rn about one Piece of work.
- Computer: one of the user's computers.

![dog's terms: a pull request, its review, and its mends](images/concepts-pull-request.svg)

- Pull request: the change that a Piece of work or a Mend proposes to merge.
- Review: what someone who didn't make a Pull request found by using it as the user would.
- CI failure: a check of CI that failed on a Pull request.
- Mend: a change, made apart from a Piece of work, that undoes its CI failures.

### Components

- Only one script deals with what runs the sessions, either herdr or Claude Code by itself, so that
  the other parts work the same with either.
- A script that uses no model looks for changes on GitHub, so that waiting for a CI failure costs
  the user none of their Claude usage.
- One role makes a Mend and another judges it, so that no Mend reaches a piece on its maker's word
  alone.
- records sends a piece's take, stop, or change of activity to GitHub before it answers, and
  refuses it where GitHub can't take it, so that two computers never go on with one piece. It keeps
  each other write and sends it once it can, so that the user goes on offline.
- records writes one at a time on a computer, as dog's conversation and the knowledge hook of each
  piece's session write at once.
- sessions records apart a worktree whose Session runs, one that waits with no Session, and a
  Mend's, so that neither watch nor a session's command takes one for another.
- In herdr, sessions has herdr make each worktree, as herdr shows the user only the worktrees that
  it made, and ends a Session by Claude Code's own command, so that the workspace stays where the
  user works.
- Only one module of the shared scripts reads what gh says, so that a change of gh's output
  reaches nothing else.

![dog's components](images/components.svg)

- commands (skills): answers for letting the user start and stop dog.
- agent definitions (agents): answers for what Claude Code lets each role use.
- knowledge hook (hook): answers for a Session never losing what the user said once.
- orchestrator (prompt, main conversation): answers for each Piece of work having its place and
  getting what's meant for it.
- evaluator (prompt, subagent): answers for finding where a Pull request fails the user when they
  use it.
- CI agent (prompt, subagent): answers for finding a CI failure's cause and making its Mend.
- watch (script): answers for noticing what happens to the Pull requests.
- sessions (script): answers for the Sessions and worktrees on this Computer, from their start to
  their end, with no work lost.
- records (script): answers for each Computer holding the same records of the user's words and
  Pieces of work, with no secret among them.

Pylint fails on an import cycle between the scripts, and no tool checks the direction between the
layers.

| State | Held by | For how long |
|---|---|---|
| The Values, and the Evaluations and Arrangements for every piece | records | Until the user changes them |
| Where each Piece of work stands, and what holds for it alone | records | Until the user deletes it |
| Which Sessions and worktrees lie on this Computer | sessions | As long as the worktree lies there |

### Flows

- Each point of a piece stays between the user and rn in the piece's session, and each Review, Mend,
  and CI failure that needs the user goes there too, so that the user settles a piece in one place.
- dog speaks to a piece's session as its user only to start and stop rn and to pass on what the user
  said once. Otherwise, it speaks as another session, so that rn takes nothing that dog says for the
  user's decision.
- A Mend reaches a piece only by a Pull request into the piece's branch, so that making the Mend
  doesn't disturb the piece's session and the Mend waits for no merge into main.
- Outside herdr, dog gives a running Session a word by stopping it and waking it, as Claude Code
  otherwise gives the word to a copy of the Session.
- A merged piece's Mend branch goes from GitHub before the piece's own, as GitHub otherwise moves
  the Mend's open Pull request onto the branch that the merge went into, where it stays open.
- watch remembers what it told only while it runs, so that each new conversation of dog hears of
  each CI failure that still stands.
- Each wait is as long as what it waits for allows:
  - A stop waits at most ten minutes, long enough for a running turn to end and for rn to push
    where the piece stands, while `/dog:dn` still ends within minutes.
  - A stop looks for the turn that takes rn's stop every quarter second, less than the shortest
    turn, as Claude Code shows a turn only while it runs. Then it looks every five seconds, which
    leaves many looks within its limit, while each look costs little beside the wait.
  - A stop outside herdr looks every quarter second for the stopped Session's end, under the 0.6
    seconds or so that an end takes. A shorter wait would only run `claude` more often.
  - watch looks every five minutes, as the user asked for, and less often where its looks till the
    limit resets would take more than a tenth of what's left of GitHub's rate limit, so that the
    rest stays for the user, rn's sessions among their use. A look costs at most one point for each
    Pull request, and reading the limit costs none.

#### A piece starts with all that the user said once

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant R as records
  participant S as sessions
  participant P as the piece's session
  participant K as knowledge hook
  U->>O: Value, Evaluation, Arrangement
  O->>R: Value, Evaluation, Arrangement
  U->>O: Issue
  O->>R: Piece of work
  R->>O: Value, Evaluation, Arrangement
  O->>S: Issue, Value, Evaluation, Arrangement
  S->>P: Issue, Value, Evaluation, Arrangement
  P->>K: Session
  K->>S: Session
  R->>S: Value, Evaluation, Arrangement
  S->>P: Value, Evaluation, Arrangement
```

#### A review comes back to where the user asked for it

```mermaid
sequenceDiagram
  actor U as user
  participant P as the piece's session
  participant O as orchestrator
  participant E as evaluator
  U->>P: Pull request
  P->>O: Piece of work
  O->>E: Pull request, Value, Evaluation, Arrangement
  E->>O: Review
  O->>P: Review
  P->>U: Review
```

#### The CI agent mends a CI failure apart from the piece

```mermaid
sequenceDiagram
  participant S as sessions
  participant W as watch
  participant O as orchestrator
  participant C as CI agent
  participant E as evaluator
  participant P as the piece's session
  S->>W: Piece of work
  W->>O: CI failure
  O->>C: CI failure, Value, Evaluation, Arrangement
  C->>S: Mend
  C->>O: Mend
  S->>W: Mend
  W->>O: Mend
  O->>E: Pull request, Value, Evaluation, Arrangement
  E->>O: Review
  O->>P: Mend
```

#### A piece stops on one computer and goes on from another

```mermaid
sequenceDiagram
  actor U as user
  participant C as commands
  participant O as orchestrator
  participant S as sessions
  participant P as the piece's session
  participant R as records
  U->>C: Piece of work
  C->>O: Piece of work
  O->>S: Piece of work
  S->>P: Piece of work
  P->>O: Piece of work
  O->>R: Piece of work
  U->>C: Piece of work
  C->>O: Piece of work
  R->>O: Piece of work
  O->>S: Piece of work
  S->>P: Piece of work
```

#### A merge ends its piece and reaches the others

```mermaid
sequenceDiagram
  participant W as watch
  participant O as orchestrator
  participant S as sessions
  participant R as records
  participant P as each other piece's session
  W->>O: Pull request
  O->>S: Piece of work
  O->>R: Piece of work
  O->>P: Pull request
```

### Deployment

- Each piece's session runs in herdr where the user runs dog in herdr, and otherwise in the
  background of Claude Code, so that the user finds it in the tool that they already work in and
  needs no other.

![dog's deployment](images/deployment.svg)

The user sets up a computer as [dog's README](README.md#requirements) says, with a
private GitHub repository of their own. They install dog from the ccpm marketplace, which installs
rn too, and start dog by typing `/dog:up` in Claude Code.

### Directory structure

```text
plugins/dog/                 what Claude Code installs for the user, with rn beside it, and with
│                            PRODUCT.md and ARCHITECTURE.md
├── skills/                  commands
├── agents/                  agent definitions
├── hooks/                   knowledge hook
└── domain/                  orchestrator, evaluator, CI agent
    ├── schemas/             the form of what the prompts and the scripts hand one another
    └── scripts/             what several of the scripts share
        ├── watch/           watch
        ├── sessions/        sessions
        └── records/         records
dev/dog/                     what only dog's developers need
└── tests/                   the unit tests of the scripts
```

## Test strategy

| Check | Test target | Kind | When | Exit criteria or measure |
|---|---|---|---|---|
| Lint | Parts | Quality | During the work | 0 findings, where a comment in code is one, unless it's a directive to a tool, a license notice, or a test's Given, When, and Then. TODO(rn@ccpm): the ast-grep scan that finds comments, run by `dev/checks/check.sh`. |
| Static analysis | Parts | Quality | During the work | 0 findings. |
| Complexity analysis | Parts | Quality | During the work | Each limit at the default of the tool that checks it. |
| Unit testing | Parts | Quality | During the work | Every case passes. |
| Code coverage | Parts | Quality | During the work | 100% statement (C0) and branch (C1) coverage. |
| Data compatibility testing | Parts | Quality | During the work | dog reads, without loss, each kind of record that each earlier version of dog wrote. |
| Security testing | Architecture | Quality | During the work, by the unit tests of records, the only script that checks what's kept | The records script refuses each write that holds a token, a key, or a password. |
| Contract testing | Architecture | Quality | Apart from the work | For each recorded step, each program outside dog that its scripts run gives the same result as its double. |
| Scenario testing | Product | Quality | At stages | The user's E2E run reaches its result with no stop that a fault caused. |
| Installation testing | Product | Quality | At stages | The documented commands install, update, and uninstall dog, and rn with it, on a fresh system. |
| Configuration testing | Product | Quality | During the work, as it runs the unit tests and not dog whole | Every unit test passes on Python 3.9 and on the newest Python, both on Linux, and each case of how a session runs passes both with herdr and without it. CI runs nothing on macOS. |
| Conformance and compliance testing | Product | Quality | During the work, as it takes seconds and doesn't run dog | The host's validator of plugins finds 0 faults. |
| Alpha and beta testing | Product | Benchmark | Apart from the work | The key results of [the product vision](PRODUCT.md). |
