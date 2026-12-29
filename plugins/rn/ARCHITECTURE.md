# rn architecture strategy

The user stories that these choices bring about are in [the product vision](PRODUCT.md).

## Solution strategy

### Core strategy

- rn follows [the plugin
  guide](https://github.com/lovaizu/ccpm/blob/main/.claude/rules/plugin-development.md), so that
  its parts take the shape that a developer knows from ccpm's other plugins of roles.
- Every deliverable is made and tried by one way, led by the use that its people make of it, which
  rn holds once, so that no kind of deliverable is made or tried with less.
- Every part judges by the same [principles](domain/references/principles.md), which `steering`
  gives each role as it starts, so that what doesn't matter to the Purpose is left out where it
  would come in, not weighed out once it was made, tried, and waited for.
- An order that an AI's steps must keep is held by starting them apart, not by a sentence that asks
  for it, as an AI skips such a sentence, so that no step runs before the record that it rests on is
  written.
- Every work ends on whether the product's people came closer to its purpose, so that a product that
  runs but doesn't bring them there isn't taken as done.
- One part leads the work by judgment, bound only by the Purpose that the user agreed to and by what
  they confirm, as not every case can be foreseen, and a procedure leaves the unforeseen one to no
  one. The flow, the roles, and the scripts are its means.
- Each other part answers for one thing and knows by itself what it gets and hands back, so that a
  new role adds nothing to the part that leads.
- rn divides its responsibilities, contexts, and phases as [what rn is](domain/about-rn.md) says,
  so that the orchestrator judges by the same account that rn's developers change rn by.
- Scripts do each step that has one right result, such as keeping the state of the work, and an AI
  makes each judgment, so that the work goes on the same way in any conversation and unit tests show
  that it does.
- A script makes each message to the user from the Steering, in one form for every situation, and
  the orchestrator adds only what the user is to do, so that no message rests on an AI's memory or
  buries what's asked in rn's insides.
- A best practice for each kind of deliverable holds only what is its kind's, apart from the roles,
  and works with no other, so that a new kind changes no role, and each holds in any work, whichever
  phases it skips.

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
- UAT: the user acceptance test, a try of the whole as its people would use it, which judges
  whether they came closer to the Purpose than without the work.
- Task: what to make, mend, refactor, or role-play in a Phase.
- Plan: the Tasks left, divided to run at the same time where they can, with what decides when the
  user has the work done.
- Fact: something new that could change the Design or the Plan, such as the user's words or a role's
  Result.

![rn's terms: how a task's deliverables are made](images/concepts-task.svg)

- Deliverable: what the work makes in the user's repository for the people it's for, such as a
  README.
- Best practice: what practitioners know of making a Deliverable of one kind.
- Round: one making or refactoring of a Task's Deliverables with its trial, or the trial alone of a
  user story.
- Problem: what the user or a role found wrong in a Deliverable.
- Fix: one mending of a Task's Deliverables that removes a Problem, with the test of that Problem on
  the mended Deliverables.
- Hypothesis: a doubt of whether a Deliverable serves its people, or of what causes a fault, settled
  at its pinpoint, the one point where it shows.
- Trial copy: a throwaway copy of the user's repository, for trying a Deliverable in.
- Result: what a role hands back at the end of its part of a Round or a Fix.
- Point: a question that a role can't settle.

### Components

- The components lie in layers, and the entries, which Claude Code reads, lie apart from what they
  start, so that a change in the form of a skill, an agent, or a hook setting reaches only the
  entries.
- A script raises one of three faults by who can clear it, so that no script claims what it didn't
  do: `Wrong` for an input that whoever ran it mends, `Missing` for something outside the work that
  the user clears, and `CantRun` for a step that couldn't run.
- git and gh are the only programs outside rn that its scripts run, both through `host`, so that a
  test can put a double in their place.
- rn gives each part its place outside the worktree and removes it whole, so that no part picks its
  own and leaves files that nothing tells the user of.
- A part of a Deliverable that's still to make is marked `TODO(rn@ccpm):`, so that no one takes it
  for their own `TODO:` note, and the work isn't handed over with it.
- What must happen each time a role ends is a hook's, so that no instruction to a role holds it. The
  hook learns of the work only from the role's reply, so each role ends its reply with a path.
- `steering` alone moves the Flow, at each write, so that no other part decides where the work stands.
- What the architect, the decomposer, or a role of a Task gets waits for it in a file, so that the
  line that starts it stays one line, and a new role adds nothing for the orchestrator to know.
- The line that starts an agent names its model, so that the user can name another. A fork takes the
  conversation's own, as no plugin's agent can inherit it.
- `steering` tells the orchestrator, beside its answer, what an AI has been seen to miss, so that the
  orchestrator doesn't rest on remembering it.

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
- evaluator (prompt, subagent): answers for finding where a Deliverable, made, refactored, or
  mended, fails the people it's for when they use it.
- fixer (prompt, subagent): answers for mending a Problem in a Deliverable.
- refactorer (prompt, subagent): answers for making a Deliverable easy for a person to read and
  change.
- inspector (prompt, subagent): answers for the pull request being one that its author would ask
  others to review, and for each Deliverable in it failing no one in what its kind's best practice
  foresees, whoever made it.
- acceptance-tester (prompt, subagent): answers for judging whether the work brought the product's
  users closer to the Purpose.
- role-ended hook (script): answers for taking in the roles' Results.
- steering (script): answers for the Steering, for what each role gets, and for the user seeing
  where the work stands and what runs.
- repository (script): answers for making and finding the work's folder in the user's repository, and
  for the Trial copies.
- what rn is (reference file): answers for why rn is divided as it is and what each part gives, for
  the orchestrator to judge by.
- principles (reference file): answers for what every part judges each thing by.
- one way (reference files): answers for how a Deliverable of any kind is made and tried, by which
  use of its Best practice, and what the roles that make, mend, or refactor one share.
- best practices (reference files): answers for who uses a Deliverable of each kind, where they're
  at a loss, how it's tried, and what makes it good.

Pylint fails on an import cycle between the scripts, and no tool checks the direction between the
layers.

| State | Held by | For how long | Why it's held |
|---|---|---|---|
| The Steering | steering | Until the user deletes it | The work goes on from it in any conversation. |
| The closed Tasks and met Opportunities | steering | Until the user deletes them | No id is given again, and the architect and the decomposer see what was done. |
| The Facts that no Design or Plan has taken | steering | Until one takes them | A Fact that comes while the architect or the decomposer runs waits for the next one. |
| The Tasks that a Fact broke | steering | Until a Plan along the new Design is taken | They stand on what no longer holds, so none starts. |
| What the user was asked and hasn't answered | steering | Until `steering settle` or `steering mark answered` takes the answer | Each later message asks it again, in any conversation. |
| Which parts run now | steering | Until each ends, or the work stops | The user sees what runs, and no part starts twice. |
| The Rounds and Fixes that the roles leave one another | steering | Until their Task closes | Each role goes on from the last one's Result, and the pull request holds only the work's changes. |

### Flows

- Every role works through the orchestrator, never with the user or another role, so that one part
  holds the whole of the work and the user has one contact.
- The evaluator is started once to role-play the use and, where that leaves a Hypothesis, once more
  to test each at its pinpoint, so that no run is spent where nothing is in doubt.
- The people of a Deliverable are those who use it directly, as its Best practice names them, and
  the people of the work's Outcome are played where a user story or the whole is tried, so that each
  trial answers for what its own people get.
- A user story whose parts more than one Task makes is role-played once they stand, so that what
  shows only where the parts meet is found before the UAT.
- What an inspection finds is of two kinds: what keeps the people from the Purpose is mended at
  once, and what only needs tidying once at the end. The whole is looked at once, and after it only
  what was mended with what the mend reaches, and a trouble that a mend brought or didn't end goes
  back to the Design, so that no mend is laid on another and the inspection comes to an end.
- A fault is mended only once its cause is known, and what's suspected of an unknown cause is the
  next Hypothesis, so that no mend adds a rule for one case and leaves what brought it about.
- After a fixer's mend, the evaluator tests the same Problem on the Fix, as it would a Hypothesis, so
  that no mend is taken as done unseen, while a mend that changes the form of a Deliverable is a new
  Round of its generator, role-played anew, as the Problem's test alone can't show what a new form
  brings.
- The Design answers for the whole, before anything is made, what the people meet now, what that
  lacks of the Purpose, what the change reaches, whether it brings them to the Purpose, and what new
  trouble it brings. Each making and mend answers the same within its part, the inspection checks
  the answers on the real thing, and the request to merge tells them, so that no one meets by
  mending what a look at the whole would have shown.
- A new request of the user's goes back to the Design before anything is made for it, so that it
  isn't laid on top of what stands.
- The acceptance-tester's judgment changes the Plan where the users came no closer to the Purpose,
  and goes with the request to merge where they did, after the user's own try where the
  work changes on purpose how a user interface feels to use,
  so that the user merges only what gets its people nearer.
- Before a refactorer changes a file, `steering` records the worktree as a commit that no branch
  holds, with the branch's own commit beneath it, so that the evaluator sees what the refactoring
  lost. Another computer has the branch's commit alone, which lacks what wasn't committed then.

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

#### One role makes or refactors, and another tries

```mermaid
sequenceDiagram
  participant O as orchestrator
  participant S as steering
  participant G as generator or refactorer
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
  E->>H: Hypothesis
  H->>S: Hypothesis
  E->>O: Result
  S->>O: Round, Hypothesis
  O->>E: Round, Hypothesis
  R->>E: Trial copy
  E->>H: Result
  H->>S: Result
  E->>O: Result
```

#### A problem is mended and tested again

```mermaid
sequenceDiagram
  actor U as user
  participant C as commands
  participant E as evaluator
  participant I as inspector
  participant O as orchestrator
  participant S as steering
  participant F as fixer
  participant R as repository
  participant H as role-ended hook
  U->>C: Problem
  C->>O: Problem
  E->>O: Result
  I->>H: Problem
  H->>S: Problem
  S->>O: Problem
  O->>S: Task, Problem
  S->>O: Fix, Best practice
  O->>F: Fix, Best practice
  F->>H: Result
  H->>S: Result
  F->>O: Result
  S->>O: Fix, Problem
  O->>E: Fix, Problem
  R->>E: Trial copy
  E->>H: Result
  H->>S: Result
  E->>O: Result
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
plugins/rn/                  what Claude Code installs for the user, with PRODUCT.md and
│                            ARCHITECTURE.md
├── skills/                  commands
├── agents/                  agent definitions
├── hooks/                   hook settings
└── domain/                  the prompts of the orchestrator and the roles, and what rn is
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
| Lint | Parts | Quality | During the work | 0 findings, where a comment in code is one, unless it's a directive to a tool, a license notice, or a test's Given, When, and Then. |
| Static analysis | Parts | Quality | During the work | 0 findings. |
| Complexity analysis | Parts | Quality | During the work | Each limit at the default of the tool that checks it. |
| Unit testing | Parts | Quality | During the work | Every case passes. |
| Code coverage | Parts | Quality | During the work | 100% statement (C0) and branch (C1) coverage. |
| Data compatibility testing | Parts | Quality | During the work | rn reads, without loss, each kind of record that each earlier version of rn wrote. |
| Scenario testing | Product | Quality | At stages | An E2E run in the user's place reaches its result with no stop that a fault caused. |
| Installation testing | Product | Quality | At stages | The documented commands install, update, and uninstall rn on a fresh system. |
| Configuration testing | Product | Quality | During the work, as it runs the unit tests and not rn whole | Every unit test passes on Python 3.9 and on the newest Python, both on Linux. CI runs nothing on macOS. |
| Conformance and compliance testing | Product | Quality | During the work, as it takes seconds and doesn't run rn | The host's validator of plugins finds 0 faults. |
| Alpha and beta testing | Product | Benchmark | Apart from the work | The key results of [the product vision](PRODUCT.md), and whether the Steering stays short enough to read whole as long work goes on. |
