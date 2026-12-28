# rn architecture strategy

The user stories that rn is built for are in [the product vision](PRODUCT.md).

## Solution strategy

### Core strategy

- rn follows [the plugin
  guide](https://github.com/lovaizu/ccpm/blob/main/.claude/rules/plugin-development.md), so that
  its parts take the shape that a developer knows from ccpm's other plugins of roles.
- Every deliverable is made and tried by one way, led by the use that its people make of it, which
  rn holds once, so that no kind of deliverable is made or tried with less.
- Every work ends on whether the product's people came closer to its purpose, so that a product that
  runs but doesn't bring them there isn't taken as done.
- One part leads the work by judgment, bound only by the Purpose that the user agreed to and by what
  they confirm, as not every case can be foreseen, and a procedure leaves the unforeseen one to no
  one. The flow, the roles, and the scripts are its means.
- Each other part answers for one thing and knows by itself what it gets and hands back, so that a
  new role adds nothing to the part that leads.
- Each part has the context that its judgment needs, as [what rn
  is](domain/about-rn.md) says.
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
- A best practice for each kind of deliverable holds only what is its kind's, apart from the roles,
  and works with no other, so that a new kind changes no role, and each holds in any work, whichever
  phases it skips.

<!-- TODO(rn@ccpm): the roles carry out the one way from domain/references/one-way.md, every work
ends on the acceptance-tester's judgment, and each best practice stands alone. -->

### Responsibilities, contexts, and phases

[What rn is, and why it's so](domain/about-rn.md) holds how rn is divided, which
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
- UAT: a try of the whole as its people would use it, which judges whether they came closer to the
  Purpose than without the work.
- Task: what to make, mend, or refactor in a Phase.
- Plan: the Tasks left, divided to run at the same time where they can, with what decides when the
  user has the work done.
- Fact: something new that could change the Design or the Plan, such as the user's words or a role's
  Result.

![rn's terms: how a task's deliverables are made](images/concepts-task.svg)

- Deliverable: what the work makes in the user's repository for the people it's for, such as a
  README.
- Best practice: what practitioners know of making a Deliverable of one kind.
- Round: one making or refactoring of a Task's Deliverables, with its trial.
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
- evaluator (prompt, subagent): answers for finding where a Deliverable, made or refactored, fails
  the people it's for when they use it.
- fixer (prompt, subagent): answers for mending a Problem in a Deliverable.
- refactorer (prompt, subagent): answers for making a Deliverable easy for a person to read and
  change.
- inspector (prompt, subagent): answers for the pull request being one that its author would ask
  others to review.
- acceptance-tester (prompt, subagent): answers for judging whether the work brought the product's
  users closer to the Purpose.
- role-ended hook (script): answers for taking in the roles' Results.
- steering (script): answers for the Steering, for what each role gets, and for the user seeing
  where the work stands and what runs.
- repository (script): answers for finding the work in the user's repository, and for the Trial
  copies.
- what rn is (reference file): answers for why rn is divided as it is and what each part gives, for
  the orchestrator to judge by.
- one way (reference file): answers for how a Deliverable of any kind is made and tried.
- best practices (reference files): answers for who uses a Deliverable of each kind, where they're
  at a loss, how it's tried, and what makes it good.

<!-- TODO(rn@ccpm): domain/references/one-way.md, the evaluator's trial of a refactoring, the
acceptance-tester's judgment, and the best practices' account of users and trial. -->

#### Choices inside the scripts

- A command raises one of three faults by who can clear it: `Wrong` for an input that whoever ran it
  mends, `Missing` for something outside the work that the user clears, and `CantRun` for a step
  that couldn't run, so that no command claims what it didn't do.
- The form check refuses a schema keyword that it doesn't check, rather than pass what it didn't
  check.
- git and gh are the only programs outside rn that it runs, both through `host`, so that a test can
  put a double in their place.
- rn gives each part its place outside the worktree and removes it whole, as a role that chose its
  own left hundreds of megabytes that nothing told the owner of.
- The mark of a part still to make is `TODO(rn@ccpm):`, as a plain `TODO:` is someone else's note and
  a bare `rn` can be someone's nickname. The source builds it from its owner, so that no line of rn's
  own stops the hand-over of a work that changes rn.
- What must happen each time a role ends is a hook's, so that no instruction to a role holds it.
  Claude Code tells the hook of the work only by the role's reply, and hands what the hook says only
  to the role that ends.
- A task that closes loses its Rounds and Fixes, so that the pull request holds only the work's
  changes. No later step reads them. Its record stays, so that no id is given again.
- Each write of the Steering ends by moving the flow, so that no other part decides where the work
  stands. While a Fact isn't planned, the work stays, as a phase's tasks may be missing.
- A write locks the work's folder itself, as roles of different tasks end at the same moment as the
  orchestrator writes, and a lock file in the folder would go into the pull request. Each record
  replaces the old one whole, as a read takes no lock.
- An agent that rn starts runs on the model of its line unless the user names another. A fork takes
  the conversation's own, which no plugin's agent can inherit.
- What a role gets waits for it in a file, so that the line that starts it stays one line, and a new
  role adds nothing for the orchestrator to know. A refactorer gets each best practice of its kind
  beside its refactoring's, as a refactoring keeps the form that each template of its kind gives.
- A task waits only until an architect or a decomposer is asked, so that neither is skipped, while
  what the last plan freed and no Fact breaks goes on as they design and plan.
- A change of the tree or of the flow's phases is a Fact, so that the decomposer is asked whether or
  not the orchestrator sees to it.
- Steering's writes refuse records that another version of rn wrote until they read into this rn's
  form, so that no step meets another form part way.
- A stop keeps only the parts that the orchestrator named, as the rest of the record says what else
  is due again.

#### What steering tells the orchestrator

Beside its answer, `steering` tells the orchestrator what an AI has been seen to miss:

| Notice | Why |
|---|---|
| The user hasn't seen the message | An AI took the user to have read what a command printed, or ended its turn with a summary of its own that left out what waited for them. |
| Nothing is asked, or what's asked opens the message | An AI that had asked something went on without a look at what the message still said, and a message that opened with nothing to do hid the question under it. |
| The plan is as it was made | An AI went on with a plan's next line, though what was learned since spoke against it. It's told only where the orchestrator looks at what's next, as a question at each small step would never be acted on. |
| What the merge waits for | What had to be known was tried one part after another, so the merge waited for the sum of it. |
| The work is under way | A pull request opened only at the inspection left the reviewer nothing to read and had CI start last. |
| The user's decisions are gone | An AI wrote anew what the user had decided under an older rn. |
| What a part showed stands only here | A conversation cut off lost what its own trial had shown, and the user never weighed it before the merge. It's part of the command's answer, as an AI threw away what it printed beside that. |

The Steering of an older rn reads into this rn's form before its schema checks it. `requirements` and
`design` become the architecture, which holds what they settled, and a prototype phase goes, as the
plan has the least tried early. A record that names no needs is told by the records, not the version,
as the version rises only at a release.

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
- The acceptance-tester's judgment changes the Plan where the users came no closer to the Purpose,
  and goes with the request to merge where they did, after the user's own try of a user interface,
  so that the user merges only what gets its people nearer.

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

<!-- TODO(rn@ccpm): the scripts send a refactoring to the evaluator, and the orchestrator takes the
acceptance-tester's judgment to the Plan or the request to merge. -->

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
| Lint | Parts | Quality | During the work | 0 findings, where a comment in code is one, unless it's a directive to a tool, a license notice, or a test's Given, When, and Then. |
| Static analysis | Parts | Quality | During the work | 0 findings. |
| Complexity analysis | Parts | Quality | During the work | Each limit at the default of the tool that checks it. |
| Unit testing | Parts | Quality | During the work | Every case passes. |
| Code coverage | Parts | Quality | During the work | 100% statement (C0) and branch (C1) coverage. |
| Data compatibility testing | Parts | Quality | During the work | rn reads, without loss, each kind of record that each earlier version of rn wrote. |
| Scenario testing | Product | Quality | At stages | The user's E2E run reaches its result with no stop that a fault caused. |
| Installation testing | Product | Quality | At stages | The documented commands install, update, and uninstall rn on a fresh system. |
| Configuration testing | Product | Quality | During the work, as it runs the unit tests and not rn whole | Every unit test passes on Python 3.9 and on the newest Python, both on Linux. CI runs nothing on macOS. |
| Conformance and compliance testing | Product | Quality | During the work, as it takes seconds and doesn't run rn | The host's validator of plugins finds 0 faults. |
| Alpha and beta testing | Product | Benchmark | Apart from the work | The key results of [the product vision](PRODUCT.md), and whether the Steering stays short enough to read whole as long work goes on. |

The unit tests take their shared values from the walkthrough of [the README](README.md), in
`dev/rn/tests/rn_files.py`, and write what rn's documents name, nothing of how its code reads it, so
that a case calls rn only through its interfaces. `dev/checks/scripts/practices.py`, not these
tests, holds each best practice to its schema, whose shape `dev/rn/best-practice.schema.json` gives.

<!-- TODO(rn@ccpm): the lint's check that refuses comments in code. -->
