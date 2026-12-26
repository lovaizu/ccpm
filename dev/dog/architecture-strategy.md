# dog architecture strategy

## User stories

- As a user, I want several pieces of my work going at once, so that no piece waits for another,
  while my own time goes only to what I alone can decide.
- As a user, I want to talk each piece through myself, in a place of its own, so that each ends up
  as I mean it.
- As a user, I want to work in the terminal tools that I already have, so that I needn't change how
  I work to use dog.
- As a user, I want to say only once what I value, what I check, and how my work goes, so that each
  piece and each review follows it.
- As a user, I want each piece ready to work in without setting it up myself, so that I don't find
  midway that something it needs is missing.
- As a user, I want a piece's change tried as I'd use it before I merge it, so that I'm not the
  first to meet what its maker couldn't see.
- As a user, I want CI failures mended without having to explain to anyone how to look into them, so
  that my time goes to what I alone can decide.
- As a user, I want to stop my work and go on with it later on any of my computers, so that I can
  work when and where it suits me.
- As a user, I want to set one piece aside while the others go on, so that it asks nothing of me
  until I take it up again.
- As a user, I want nothing of an ended piece left for me to clear up, so that clearing up takes
  none of my time.
- As a user, I want nothing of mine lost, closed, or merged without my agreement, so that nothing
  happens that I can't take back.
- As a user, I want my secrets to stay out of what's kept of my work, so that whoever comes to read
  those records can't use them.

## Solution strategy

### Core strategy

- dog follows [the plugin guide](../../.claude/rules/plugin-development.md), so that its parts take
  the shape that a developer knows from ccpm's other plugins of roles.
- rn makes each piece, as [its own architecture strategy](../rn/architecture-strategy.md) says, and
  dog only readies, keeps, and joins what lies around the piece, so that a piece goes as well with
  dog as with rn alone.
- Each piece runs in a session and a worktree of its own, so that pieces go on at once and the user
  talks with each piece's rn themselves. Here dog departs from the guide, whose
  [A plugin that uses another](../../.claude/rules/plugin-development.md#a-plugin-that-uses-another)
  has the orchestrator run the other plugin in the orchestrator's own conversation.
- What the user said once and where each piece stands lie in a private GitHub repository of the
  user's, so that each of their computers goes on from the same records and no one else reads them.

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

The user sets up a computer as [dog's README](../../plugins/dog/README.md#requirements) says, with a
private GitHub repository of their own. They install dog from the ccpm marketplace, which installs
rn too, and start dog by typing `/dog:up` in Claude Code.

### Directory structure

```text
plugins/dog/                 what Claude Code installs for the user, with rn beside it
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
| Lint | Parts | Quality | During the work | 0 findings. |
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
| Alpha and beta testing | Product | Benchmark | Apart from the work | The key results of [the product vision](product-vision.md). |
