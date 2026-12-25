# rn architecture strategy

## User stories

- The user wants a deliverable that the people it's for can use for what they're after.
- The user wants to try a working version early.
- The user wants to decide only what's theirs, and leave the rest of the work to rn.
- The user wants long work to go on while they're away.
- The user wants each need that they named to stay in sight until they decide on it.
- The user wants to choose the stages of development that their work goes through.
- The user wants to choose the AI model that each part of their work runs on.
- The user wants to talk, and have the work written, in the languages they choose.
- The user wants to know where their work stands.
- The user wants to stop the work and go on with it later, losing nothing.
- The user wants to call the work off, keeping what they choose of it.
- The user wants what was made fast to end up as well designed as the rest.
- The user wants their repository to change only as they agreed.

## Solution strategy

### Core strategy

- rn follows [the plugin guide](../../.claude/rules/plugin-development.md), so that its parts take
  the shape that a developer knows from ccpm's other plugins of roles.
- Making, judging, mending, refactoring, and reviewing each have an AI role with a context of its
  own, so that no role judges a deliverable by what its maker meant.
- Scripts do each step that has one right result, such as keeping the state of the work, and an AI
  makes each judgment, so that the work goes on the same way in any conversation and unit tests show
  that it does.
- A best practice for each kind of deliverable holds what makes a good one, apart from the roles,
  so that a new kind changes no role.

### Concept model

![rn's terms: the work and what it aims at](images/concepts-work.svg)

- Work: one request of the user's that rn carries out.
- Steering: the record that the work goes on from in any conversation.
- Purpose: what the user wants to do by the work, and why.
- Outcome: what the people that the work is for get once it's done.
- Opportunity: a need, a pain point, or a desire of those people, in their words.
- Solution: a way of meeting an Opportunity.
- Decision: a choice that brings the work closer to its Purpose, and that the rest of the work
  depends on.
- Flow: the stages of development that the user chose for the work.
- Stage: one step of the Flow, such as the design.
- Sign-off: the approval that ends a Stage.
- Task: what to make, mend, or refactor in a Stage.

![rn's terms: how a task's deliverables are made](images/concepts-task.svg)

- Deliverable: what the work makes in the user's repository for the people it's for, such as a
  README.
- Best practice: what practitioners know of making a Deliverable of one kind.
- Round: one making of a Task's Deliverables with its trial, or one refactoring of them.
- Problem: what the user or a role found wrong in a Deliverable.
- Fix: one mending of a Task's Deliverables that removes a Problem.
- Trial copy: a throwaway copy of the user's repository, for trying a Deliverable in.
- Result: what a role hands back at the end of its part of a Round or a Fix.
- Point: a question that only the user can settle.

### Components

- The components lie in layers, and the entries, which Claude Code reads, lie apart from what they
  start, so that a change in the form of a skill, an agent, or a hook setting reaches only the
  entries.

![rn's components](images/components.svg)

- commands (skills): answers for letting the user start, stop, and judge the work.
- agent definitions (agents): answers for what Claude Code lets each role use.
- hook settings (hooks): answers for when Claude Code runs each hook.
- orchestrator (prompt, main conversation): answers, as the user's one contact, for the work
  reaching its Purpose.
- generator (prompt, subagent): answers for making a Deliverable that brings the people it's for to
  their aim.
- evaluator (prompt, subagent): answers for finding where a Deliverable fails the people it's for
  when they use it.
- fixer (prompt, subagent): answers for mending a Problem in a Deliverable.
- refactorer (prompt, subagent): answers for making a Deliverable easy for a person to read and
  change.
- inspector (prompt, subagent): answers for the pull request being one that its author would ask
  others to review.
- role-ended hook (script): answers for taking in the roles' Results.
- permission hook (script): answers for approval prompts while the user is away.
- steering (script): answers for the Steering, and for where the work stands.
- repository (script): answers for finding the work in the user's repository, and for the Trial
  copies.
- best practices (reference files): answers for what a good Deliverable of each kind is, and how
  it's made.

Pylint fails on an import cycle between the scripts, and no tool checks the direction between the
layers.

| State | Held by | For how long |
|---|---|---|
| The Steering | steering | Until the user deletes it |
| The Rounds and Fixes that the roles leave one another | steering | Until their Task closes |

### Flows

- Every role works through the orchestrator, never with the user or another role, so that one part
  holds the whole of the work and the user has one contact.

#### The user settles and judges the work

```mermaid
sequenceDiagram
  actor U as user
  participant C as commands
  participant O as orchestrator
  participant S as steering
  U->>C: Work
  C->>O: Work
  O->>U: Point
  U->>O: Decision
  O->>S: Purpose, Decision, Flow, Task
  S->>O: Stage
  O->>U: Deliverable
  U->>C: Sign-off
  C->>O: Sign-off
  O->>S: Sign-off
```

#### One role makes, and another tries

```mermaid
sequenceDiagram
  participant O as orchestrator
  participant S as steering
  participant G as generator
  participant E as evaluator
  participant R as repository
  participant H as role-ended hook
  O->>S: Task
  S->>O: Round, Best practice
  O->>G: Round, Best practice
  G->>H: Result
  H->>S: Result
  G->>O: Result
  S->>O: Round
  O->>E: Round
  R->>E: Trial copy
  E->>H: Result
  H->>S: Result
  E->>O: Result
```

#### A problem reaches the fixer that mends it

```mermaid
sequenceDiagram
  actor U as user
  participant C as commands
  participant E as evaluator
  participant I as inspector
  participant O as orchestrator
  participant S as steering
  participant F as fixer
  participant H as role-ended hook
  U->>C: Problem
  C->>O: Problem
  E->>O: Result
  I->>O: Problem
  O->>S: Task, Problem
  S->>O: Fix, Best practice
  O->>F: Fix, Best practice
  F->>H: Result
  H->>S: Result
  F->>O: Result
```

#### A role asks what only the user can settle

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant S as steering
  participant G as generator, fixer, or refactorer
  G->>O: Point
  O->>U: Point
  U->>O: Decision
  O->>S: Decision
  O->>G: Decision
```

### Deployment

- rn runs inside Claude Code, on Python's standard library alone, so that the user installs no
  package and runs no service for it.

![rn's deployment](images/deployment.svg)

The user installs rn into Claude Code from the ccpm marketplace, and starts it by typing `/rn:up` in
a clone of a GitHub repository that they can push to.

### Directory structure

```text
plugins/rn/                  what Claude Code installs for the user
├── skills/                  commands
├── agents/                  agent definitions
├── hooks/                   hook settings
└── domain/                  orchestrator, generator, evaluator, fixer, refactorer, inspector
    ├── references/          what several of the prompts share
    ├── schemas/             the form of what the prompts and the scripts hand one another
    ├── scripts/             what several of the scripts share
    │   ├── role/            role-ended hook
    │   ├── permission/      permission hook
    │   ├── steering/        steering
    │   └── repository/      repository
    └── best-practices/      best practices
dev/rn/                      what only rn's developers need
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
| Data compatibility testing | Parts | Quality | During the work | rn reads, without loss, each kind of record that each earlier version of rn wrote. |
| Scenario testing | Product | Quality | At stages | The user's E2E run reaches its result with no stop that a fault caused. |
| Installation testing | Product | Quality | At stages | The documented commands install, update, and uninstall rn on a fresh system. |
| Configuration testing | Product | Quality | During the work, as it runs the unit tests and not rn whole | Every unit test passes on Python 3.9 and on the newest Python, both on Linux. CI runs nothing on macOS. |
| Conformance and compliance testing | Product | Quality | During the work, as it takes seconds and doesn't run rn | The host's validator of plugins finds 0 faults. |
| Alpha and beta testing | Product | Benchmark | Apart from the work | The key results of [the product vision](product-vision.md), and whether the Steering stays short enough to read whole as long work goes on. |
