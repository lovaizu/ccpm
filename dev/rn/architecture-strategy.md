# rn architecture strategy

## User stories

- As a user, I want the deliverable that I mean, so that the people it's for can use it for what
  they're after.
- As a user, I want a working version tried early, so that what doesn't serve shows before the rest
  is built.
- As a user, I want to decide only what costs much to change later, and leave the rest of the work
  to rn, so that I spend no time answering what my purpose already says.
- As a user, I want my work to reach its purpose the soonest that it can, so that I don't wait for
  parts that could have gone on at the same time.
- As a user, I want my work to go another way by itself once something new shows a better one, so
  that I don't have to watch it and point that out.
- As a user, I want long work to go on while I'm away, so that it doesn't stand still for hours
  until I'm back.
- As a user, I want each need that I named met unless I say otherwise, so that no one but me decides
  what's dropped.
- As a user, I want to agree to the way my work goes before it's far along, so that my own thoughts
  on it count while changing it costs little.
- As a user, I want to choose the AI model that each part of my work runs on, so that the judging
  keeps its quality while the rest spends less of my usage.
- As a user, I want rn to talk in my language and write in my repository's, so that I can follow
  what rn says, and those who read the work can read it.
- As a user, I want to see at a glance where my work is, what goes on and what for, and what I do
  now, so that I act at once and notice where the work skips a part of the development.
- As a user, I want to stop the work and go on with it later, losing nothing, so that I can work
  when it suits me.
- As a user, I want to call the work off, keeping what I choose of it, so that nothing that I no
  longer need is left for me to clear up.
- As a user, I want everything that's made or changed designed from all its purposes, old and new,
  so that what I get isn't inconsistent, duplicated, or patched for one case.
- As a user, I want what was made fast to end up as well designed as the rest, so that a person can
  read, understand, and change it easily.
- As a user, I want my repository to change only as I agreed, so that my own work there stays as I
  left it.

## Solution strategy

### Core strategy

- rn follows [the plugin guide](../../.claude/rules/plugin-development.md), so that its parts take
  the shape that a developer knows from ccpm's other plugins of roles.
- One part leads the work by judgment, bound only by the Purpose that the user agreed to and by what
  they confirm, as not every case can be foreseen, and a procedure leaves the unforeseen one to no
  one. The flow, the roles, and the scripts are its means.
- Each other part answers for one thing and knows by itself what it gets and hands back, so that a
  new role adds nothing to the part that leads.
- Each part has the context that its judgment needs, as [what rn
  is](../../plugins/rn/domain/about-rn.md) says.
- Designing the whole is a responsibility of its own, so that each new thing joins the purposes that
  stand instead of being laid on top for the case at hand.
- Those who make and those who judge are different roles, so that no role judges a deliverable by
  what its maker meant.
- What the roles find is weighed before anything is mended, so that only the few findings that
  matter cost the user time.
- Dividing the work has an AI role of its own, so that an AI busy leading the work doesn't patch its
  plan where it has to divide it again.
- Scripts do each step that has one right result, such as keeping the state of the work, and an AI
  makes each judgment, so that the work goes on the same way in any conversation and unit tests show
  that it does.
- A script makes each message to the user from the Steering, in one form for every situation, and
  the orchestrator adds only what the user is to do, so that no message rests on an AI's memory or
  buries what's asked in rn's insides.
- A best practice for each kind of deliverable holds what makes a good one, apart from the roles,
  so that a new kind changes no role.

### Responsibilities, contexts, and phases

[What rn is, and why it's so](../../plugins/rn/domain/about-rn.md) holds how rn is divided, which
context each part works in with what that gives and costs, and what each phase and role is for. The
orchestrator judges by the same file, so it lies in what the user installs.

### Concept model

![rn's terms: the work and what it aims at](images/concepts-work.svg)

- Work: one request of the user's that rn carries out.
- Steering: the record that the work goes on from in any conversation.
- Purpose: what the user wants to do by the work, and why.
- Outcome: what the people that the work is for get once it's done.
- Opportunity: a need, a pain point, or a desire of those people, in their words.
- Solution: a way of meeting an Opportunity.
- Design: the direction and the structure of the whole that the Work changes, and what's settled
  between its parts.
- Decision: a choice that brings the work closer to its Purpose, and that the rest of the work
  depends on.
- Flow: the phases of development that the work goes through.
- Phase: one part of the Flow: the inception, the architecture, the construction, the refactoring,
  or the inspection.
- UAT: a try of the whole as its people would use it, which shows how near the work came to its
  Purpose.
- Task: what to make, mend, or refactor in a Phase.
- Plan: the Tasks left, divided to run at the same time where they can, with what decides when the
  user has the work done.
- Fact: something new that could change the Design or the Plan, such as the user's words or a role's
  Result.

![rn's terms: how a task's deliverables are made](images/concepts-task.svg)

- Deliverable: what the work makes in the user's repository for the people it's for, such as a
  README.
- Best practice: what practitioners know of making a Deliverable of one kind.
- Round: one making of a Task's Deliverables with its trial, or one refactoring of them.
- Problem: what the user or a role found wrong in a Deliverable.
- Fix: one mending of a Task's Deliverables that removes a Problem.
- Trial copy: a throwaway copy of the user's repository, for trying a Deliverable in.
- Result: what a role hands back at the end of its part of a Round or a Fix.
- Point: a question that a role can't settle.

### Components

- The components lie in layers, and the entries, which Claude Code reads, lie apart from what they
  start, so that a change in the form of a skill, an agent, or a hook setting reaches only the
  entries.

![rn's components](images/components.svg)

- commands (skills): answers for letting the user start, stop, and judge the work.
- agent definitions (agents): answers for what Claude Code lets each role use.
- hook settings (hooks): answers for when Claude Code runs each hook.
- orchestrator (prompt, main conversation): answers, as the user's one contact, for the work
  reaching its Purpose. It steers the work and weighs the Results, and can hand either to a fork of
  its conversation.
- architect (prompt, fork): answers for the Design being made from every purpose that the product
  serves, the new one among them.
- decomposer (prompt, subagent): answers for dividing the Design's parts into Tasks so that the user
  has it soonest.
- generator (prompt, subagent): answers for making a Deliverable that brings the people it's for to
  their aim.
- evaluator (prompt, subagent): answers for finding where a Deliverable fails the people it's for
  when they use it.
- fixer (prompt, subagent): answers for mending a Problem in a Deliverable.
- refactorer (prompt, subagent): answers for making a Deliverable easy for a person to read and
  change.
- inspector (prompt, subagent): answers for the pull request being one that its author would ask
  others to review.
- acceptance-tester (prompt, subagent): answers for finding whether the whole product brings its
  users to the Purpose.
- role-ended hook (script): answers for taking in the roles' Results.
- steering (script): answers for the Steering, for what each role gets, and for the user seeing
  where the work stands and what runs.
- repository (script): answers for finding the work in the user's repository, and for the Trial
  copies.
- what rn is (reference file): answers for why rn is divided as it is and what each part gives, for
  the orchestrator to judge by.
- best practices (reference files): answers for what a good Deliverable of each kind is, and how
  it's made.

Pylint fails on an import cycle between the scripts, and no tool checks the direction between the
layers.

| State | Held by | For how long |
|---|---|---|
| The Steering | steering | Until the user deletes it |
| The Facts that no Design or Plan has taken | steering | Until one takes them |
| The Tasks that a Fact broke | steering | Until a Plan along the new Design is taken |
| What the user was asked and hasn't answered | steering | Until `steering settle` takes the answer |
| Which parts run now | steering | Until each ends, or the work stops |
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
  participant T as acceptance-tester
  U->>C: Work
  C->>O: Work
  O->>U: Purpose, Flow
  U->>O: Decision
  O->>S: Purpose, Decision, Flow
  S->>O: Phase
  O->>T: Purpose
  T->>O: Result
  O->>U: Result
  U->>C: Decision
  C->>O: Decision
  O->>S: Decision
```

#### The architect designs the whole again where a fact breaks the design

```mermaid
sequenceDiagram
  participant O as orchestrator
  participant S as steering
  participant A as architect
  participant H as role-ended hook
  O->>S: Purpose, Fact
  S->>O: Steering, Fact
  O->>A: Steering, Fact
  A->>H: Design
  H->>S: Design
  A->>O: Design
```

#### The decomposer divides the work again at each fact

```mermaid
sequenceDiagram
  participant O as orchestrator
  participant S as steering
  participant P as decomposer
  participant H as role-ended hook
  O->>S: Fact
  S->>O: Steering, Fact
  O->>P: Steering, Fact
  P->>H: Plan
  H->>S: Task
  P->>O: Plan
  S->>O: Task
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

#### A role asks what it can't settle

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
└── domain/                  the prompts of the orchestrator and the roles
    ├── references/          what several of the prompts share
    ├── schemas/             the form of what the prompts and the scripts hand one another
    ├── scripts/             what several of the scripts share
    │   ├── role/            role-ended hook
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
