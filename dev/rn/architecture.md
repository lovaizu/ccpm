# rn architecture

## User stories

- S1: the user wants to ask in their own words, and to get early what they asked for, working as
  they mean it, for the one need they agree to first. They want to choose, as the work starts, the
  stages of development that the work goes through, and to know at every point which stage it
  stands in. They want to decide what happens to each need left.
- S2: the user wants to stop rn's work and go on with it later, in any conversation, losing nothing.
- S3: the user wants to call rn's work off and have nothing of it stay on their computer or on
  GitHub.

## Solution strategy

### Principles

rn builds each deliverable up from only what its people need to reach their aim soonest, and cuts
everything else thoroughly.

- P1: the goal reached earliest
  - P1.1: each piece of work aims at one need, the one the user agrees to first.
  - P1.2: the least that runs, through every kind of deliverable that the need takes, reaches the
    user before anything more is made.
  - P1.3: once a problem is weighed, its mend starts at once, and the deliverable isn't made and
    judged again before it.
  - P1.4: the talk before anything is made grows with what the request leaves open: a request
    whose state wanted is settled takes few questions and holds one need.
  - P1.5: before the user is asked about the work, rn finds two things wherever the repository
    keeps them: the rules and documents that the work rests on, and the documents and code already
    there that the change reaches, so that the user settles each file that the change reaches in the
    plan, and each deliverable rests on those rules and documents from its first making.
  - P1.6: a prototype that the user tries to settle what's unknown is kept, and the work grows it
    into the product rather than making it again.
- P2: the user as one who uses it
  - P2.1: the user is asked only what the request and their words leave open, in plain words with
    a recommendation and why.
  - P2.2: each need that the user or the issue named stays on the list, and only the user decides
    what happens to it.
  - P2.3: each message to the user has one shape: what was done, with where the work stands, then
    what they do now, one question with numbered options or what to try, and nothing of rn's
    insides, so that they see where the work is and give feedback at once.
  - P2.4: rn talks in the user's language and writes in the repository's, asking only where they
    disagree.
  - P2.5: the user settles the work with rn in talk, starting from what they've already settled:
    what they want to do or try, the deliverables it takes, and what each deliverable's best
    practice leaves open, only the decisions settled kept.
  - P2.6: the user sees each deliverable they choose as soon as it's made, before more rests on
    it.
  - P2.7: a question of the user's gets an answer with why, and changes nothing until their words
    ask for a change.
- P3: best practices in full
  - P3.1: each deliverable is made to meet every necessary condition of its kind's best practice.
  - P3.2: the user is the first to read and try what answers whether the work asks for the right
    thing, and each other deliverable is tried before the user by one who didn't make it, with
    only what its people have.
  - P3.3: remaking has a limit, and what it leaves is weighed like any other fact, the user's
    only where a mend would change a decision of theirs.
  - P3.4: a mend confirms, the same way before it and after it, that what was there still holds.
  - P3.5: a refactoring clears what AI writes too much of and what is peculiar to AI, so that a
    person reads and understands each deliverable easily, and leaves to the user each change that
    would alter what a deliverable does for its people or what it means.
  - P3.6: a refactoring takes the whole pull request once what's made for it is whole, each
    deliverable by the best practices of its kind.
- P4: one measure of what a deliverable's people need to reach their aim soonest
  - P4.1: each fact that would change what the work aims at is weighed by one shared measure,
    before it does, by the one who holds the talk and reads what was made.
- P5: each role on its own work
  - P5.1: leading, making, judging, mending, refactoring, and inspecting are separate roles,
    each started with only what its work needs, and the one who leads weighs what the work aims
    at.
  - P5.2: each part of the work's record has one writer.
  - P5.3: a step that has one right result is done the same way each time, without a role's
    judgment, and what must hold every time is held by a check that runs every time, whatever a
    role judges.
- P6: nothing lost on a stop
  - P6.1: the work's state lives in files on its branch, so that it goes on from any conversation.
  - P6.2: a stop lets each record being written end whole before the work halts.
- P7: the user's repository left as it was
  - P7.1: each piece of work lies where the user starts it, on a branch for the work, and rn
    makes a branch or a worktree only on their words.
  - P7.2: the ready mark and the merge stay the user's.
- P8: one flow, its place always in sight
  - P8.1: for each need that a piece of work on one branch and one pull request takes on, whether
    the first or one that the user adds once the work's flow is over, rn offers the basic flow with
    the stages it recommends for that need, such as where to start and whether to make a prototype,
    and why; the basic flow holds six stages in this order: the hearing, the requirements, the
    design, development and tests, the refactoring, and the inspection.
  - P8.2: at the hearing, the user decides which stages the need goes through, and those stages,
    in the basic flow's order, are the work's own flow.
  - P8.3: the work's own flow and the stage it stands in, or that its flow is over once the last
    stage ends, are kept with the work from the hearing on, so that the user, rn, and any
    conversation that picks the work up know both at every point.
  - P8.4: the work moves on to its flow's next stage once nothing is left to make or mend in the
    stage and each word of the user's that the stage waits for is given, and on nothing else.
  - P8.5: each word of the user's that a stage waits for is kept with the work as they give it, so
    that the work stays in its stage until the word comes, whichever conversation goes on with it.
  - P8.6: the user tries the work in two stages where its flow takes them, each ending only on
    their word: in the requirements, whether it asks for the right thing, and in development and
    tests, once nothing is left to make, whether it's enough.

### Concept model

![rn's concepts](images/concept-model.svg)

- Steering\
  Holds what the work aims at, its own flow and the stage it stands in, the tasks to it, the
  user's approvals, and the decisions of its talk, for each judgment and each pick-up.
- Opportunity\
  A need, pain point, or desire, in the words of those who have it, which the user picks or leaves,
  and which breaks into smaller ones until each is small enough to solve.
- Solution\
  What its people do and get once the opportunity is met, with the assumptions they test once it's
  in their hands.
- Stage\
  One step of the basic flow: the hearing, which settles what the work aims at and its own flow;
  the requirements, the architecture with a prototype where something is unknown; the design, the
  software design and the test design; development and tests; the refactoring; or the inspection,
  the review of the pull request. The stages that a piece of work takes are its own flow, and the
  one it stands in says where the work is within it.
- Approval\
  The user's word that a stage waits for, on a deliverable they chose to see or on the stage as a
  whole, such as that the work is enough, kept so that the work stays in its stage until it comes.
- Task\
  One thing to do for the solution that the work aims at, within one stage. It changes one
  deliverable, except that a task of the requirements changes the architecture and the prototype
  together, and a task of the refactoring changes the pull request's deliverables of one kind.
- Deliverable\
  One file or folder that the work makes for the people, of one kind.
- Best practice\
  The field's established way to make one kind of deliverable, and its conditions, which making,
  judging, mending, and refactoring all stand on.
- Round\
  One making of a deliverable, judged by one who didn't make it where its stage takes a judgment,
  or one refactoring of the deliverables of one kind, or one review of the pull request.
- Fix\
  One mend of a problem once weighed, after the Rounds of one task are over. It mends each
  deliverable of that task that the problem reaches, such as both the architecture and the
  prototype in the requirements. It holds the problem in the words that raised it, and what the
  mend gave.

Strategies:

- Each need kept on the opportunity solution tree, as its people see it with no means in it, a
  small request one branch, and the solution agreed to first marked as the work's target.
  [P2.2, P1.4]\
  Intent: no need is dropped without the user's say, each part of the work serves the outcome
  through the tree, and the work knows which solution it serves.
- The tree, the tasks, and the decisions each planned again whole from the work's facts, with the
  tasks laid back from the target, first to last, each in the stage of the work's flow it belongs
  to and in the stages' order, the inspection's review a task of its own. The plan is made again
  at each role's result, and at any other fact whose content calls for it, such as the user's
  words or a finding of the review. Each task goes once it's done. [P1.2, P4.1, P8.2]\
  Intent: the work puts the least that runs in the user's hands before it makes more. A pick-up
  reads only the plan that the facts lead to now by the shortest way to the goal, as each task,
  decision, and word that no longer serves falls away. Each need stays for the user to decide, and
  the commits keep the history.\
  Over: the last steering taken and added to, as #216's steering kept the tree's first words but
  for a few, only gained tasks, and grew from 7 to 29 decisions over 27 records; each decision
  dropped by a rule once a later one replaces it or the work carries it out, as only a plan made
  again from the facts drops each task, decision, and word that no longer serves the goal.
- Each deliverable that the user wants to see once it's made kept as a decision, shown to them
  once its task goes, before the next starts, and their word on it kept as an approval.
  [P2.6, P8.5]\
  Intent: what rests on it waits for their word, from any conversation.
- The work's own flow and the stage it stands in kept in the steering from the hearing on, both
  kept when the work rewords its target, the flow kept as over once its last stage ends, and a
  need added once the flow is over started on a flow of its own at a hearing.
  [P8.1, P8.2, P8.3, P6.1]\
  Intent: the work's files alone say at every point which stages the work takes and where it
  stands among them, while a reworded target stays the same one.
- Each stage waiting for the user's approval of each of its deliverables that they chose to see.
  Three stages also wait for an approval of the stage as a whole: the hearing for the user's word
  on the aim and the flow, the requirements for their word that the requirements meet what they
  ask, and development and tests for their word that the work is enough.
  [P8.4, P8.5, P8.6, P2.6]\
  Intent: each stage ends where the user meant it to, and a stage that waits for no word of theirs
  ends once its work is done.
- Each decision of the work's talk kept in a line. [P2.1]\
  Intent: no conversation asks it again.
- Each remedy that a Round's judgment brings kept as a decision of the work. [P3.3]\
  Intent: the next Round and each later mend rest on what was weighed.
- Each task's next role kept in the steering, and a task whose deliverable holds closed as
  completed. [P5.2]\
  Intent: the steering alone says what comes next, and the record shows as completed each task
  whose deliverable holds.
- Each task named by an id never given again, and each task closed moved to a record of its own.
  [P5.2]\
  Intent: a task's words, its Rounds, and its record name one task, as a deliverable that spans
  many files, or one that two tasks make in turn, has no one path to name it by.
- Each task's Rounds and Fixes kept on the branch while the task is under way, beside one another,
  each Fix with the problem in the words that raised it, and removed for good once the task
  closes. [P6.1]\
  Intent: a pick-up finds each Round and Fix under way and starts it again on the same deliverable
  and problem, and whoever reviews the pull request reads only what the work changed, as no step
  reads the Rounds and Fixes of a task that has closed.
- The version of rn that the work is caught up to kept in the steering, and a work of another
  version caught up to this rn whole before it goes on. [P5.2]\
  Intent: the user updates rn between conversations for what the new one does, and the work goes
  on from where it stopped as this rn would have made it.

### Components

![rn's components](images/components.svg)

- orchestrator (prompt)\
  Leads the work through its flow to the need the user agreed to, as the user's one contact, and
  keeps what the work aims at to what a deliverable's people need to reach their aim soonest, with
  every need named kept for the user to decide.
- references (document)\
  Hold how a maker and an evaluator use a best practice.
- generator (prompt)\
  Makes a deliverable with which its people reach their aim, by its kind's best practice.
- evaluator (prompt)\
  Checks, as the people, whether a deliverable reaches their aim.
- fixer (prompt)\
  Mends each deliverable that a problem once weighed reaches, among those of a task whose Rounds
  are over.
- refactorer (prompt)\
  Refactors the pull request's deliverables of one kind by the best practices of that kind,
  keeping what they do and mean.
- inspector (prompt)\
  Reviews the work's pull request as its author would before asking for review.
- scripts (script)\
  Does each step that has one right result, and alone writes where the work stands.
- hook (hook)\
  Holds what must hold every time, whatever a role judges.

Strategies:

- The steering written by scripts alone, from the aim that the orchestrator weighed, from each
  role's result, and from each word of the user's that the orchestrator hands on. [P5.2, P8.5]\
  Intent: no part of the record has two writers, and the work's standing moves the same way at
  each event.
- The work moved on to its flow's next stage, or its flow kept as over after the last, by the
  scripts alone, at whichever write leaves the stage with no task open and each approval that it
  waits for kept. [P8.4, P8.3]\
  Intent: the stage moves on one condition at every event and from any conversation, and a test
  of the scripts shows at each push that it does.\
  Over: the orchestrator asking for the move as a stage ends, as a prompt's result varies from run
  to run and only the user's E2E run checks it; the hook moving it as a role ends, as the hearing,
  the user's tries, and their approvals end no role.
- Each fact that would change what the work aims at weighed by the orchestrator itself, against
  the user's words and the deliverables as they stand, and given to a script that takes it into
  the steering. [P4.1, P5.2]\
  Intent: the one who heard the user and can answer why decides, so the user's meaning isn't
  passed through another's summary, and the steering keeps one writer.
- The measure of what a deliverable's people need to reach their aim soonest, the opportunity
  solution tree, and the tasks planned back from the target written in the orchestrator's prompt,
  as what it holds to, in place of a best practice of its own. [P4.1]\
  Intent: the one role that weighs what the work aims at holds the practices it weighs by, and
  judges each case that its steps don't name by them.
- The outcome kept as the user agreed to it: what they're after behind their words, as the
  orchestrator read it from them. [P2.5]\
  Intent: the work aims at what the user is after, which their first words seldom say in full.
- Each problem with a deliverable whose Rounds are over, among them what the Rounds leave at the
  limit, weighed by the orchestrator, then handed to a new fixer or left, with no refactoring after
  a mend. [P1.3, P3.3]\
  Intent: the mend changes only what was weighed, and starts without new Rounds, so that a small
  mend, such as a rename, costs the work no more than the mend itself, and the refactoring stage
  brings what the mends before it made to the best practices once, while the user is asked only
  what's theirs to decide.
- The hearing, the first stage, the orchestrator's alone, held as talk that starts from what the
  user has already settled, one question at a time with a recommendation, with each fact looked up
  rather than asked, such as what the repository's rules and documents settle, and each decision
  kept only where the goal needs it, such as the stages that the work takes, which the user decides
  from the basic flow that the orchestrator offers. [P2.5, P1.4, P1.5, P8.1, P8.2]\
  Intent: a user who comes with much of the work decided gives it at once, and what they haven't
  thought through is drawn out, so that only the decisions the goal needs fix the work's direction,
  before anything is made.
- How a maker and an evaluator use a best practice kept once, in the references, which each of
  them reads before its work. [P3.1, P3.2]\
  Intent: each role that makes, mends, refactors, or judges reads a best practice the same way, so
  that the evaluator asks what the maker answered.
- Each best practice naming no other kind as what it rests on. [P3.1]\
  Intent: each best practice serves alone.
- Each question of the user's answered by the orchestrator from the work as it stands, before
  anything is weighed. [P2.7]\
  Intent: the user talks a point through with the one who can answer why, and nothing is remade
  on a question they only asked.
- What changes named as the files where they exist, and as the rough deliverables where they don't
  yet, among them each document and piece of code already there that the change reaches, each with
  whether the user wants to see it once it's made. [P1.5, P2.5, P2.6]\
  Intent: the user knows what the work touches, the plan changes each file that the change
  reaches, and the user sees early each deliverable whose rework would cost most if it came all at
  the end.
- The rules and documents that each deliverable rests on, wherever the repository keeps them, such
  as a CONTRIBUTING file or a design document, named in the work's decisions. [P1.5]\
  Intent: each Round, from the first, makes the deliverable on what it rests on.\
  Over: the rules that Claude Code loads, as it loads them only from its own places and misses
  rules that a repository keeps elsewhere; the inspector's review of the pull request, as it comes
  only at the end, and each file it finds out of step takes a task after the code is done.
- Each search handed by the orchestrator to a subagent: the one of the repository before the
  hearing, for the rules and documents that the request rests on and the documents and code that
  it reaches, made again where the hearing goes beyond what it covered, and the one for the ways
  to make a need, whose subagent checks that each way holds before it's offered. [P1.5, P5.1]\
  Intent: the orchestrator's context holds the talk and the work, and the user picks only among
  ways that hold.
- The orchestrator putting the purpose before rn's steps and scripts, and having the writer of a
  part set right what stands in its way. [P2.1]\
  Intent: no detour that only rn's insides make reaches the user.
- Each deliverable given the kind of its best practice, the repository's own over rn's; where
  neither has one, a best practice of its kind made first by the meta kind, recommended, or the
  general kind. [P3.1]\
  Intent: what's made holds the quality its kind needs, the repository's later work makes the
  same kind the same way, and a deliverable of no known kind still holds what every deliverable
  needs.
- Each opportunity shown numbered in the user's words, and the first recommended with its
  grounds, where the tree has more than one. [P2.1]\
  Intent: the user judges only which need brings them closest to what they're after.
- The languages proposed once at the start and kept as the user's decisions. [P2.4]\
  Intent: the user reads rn in their own language, and others read the repository in its own.
- The requirements made by one generator, with no evaluator: the architecture, and where the user
  chose a prototype, the prototype with it, as the two can't be made apart. The user reads the
  architecture and tries the prototype, a new fixer mends both in one Fix on what they find, and
  the task closes with the user's approval that the requirements meet what they ask.
  [P3.2, P8.6, P1.6]\
  Intent: the user, who reads the requirements whole to agree to them, reads them first, as an
  evaluator before them adds a reading they make anyway, and what's unknown is settled by their
  try before the design rests on it.
- One generator and one evaluator for each Round of the software design, of the test design, and
  of development and tests, the evaluator judging each condition that one trial reaches.
  [P3.1, P3.2]\
  Intent: the people's use is one act, so it's tried once and judged whole, and what the
  prototype made for speed goes through the design before it's built on.
- The evaluator given the deliverable and its best practice, never what rn meant. [P3.2]\
  Intent: it meets only what the people would meet.
- The refactoring, once the stage before it in the work's flow ends, over the whole pull request
  kind by kind, a new refactorer for each kind, with no evaluator: code by the best practices of
  software design, test design, code, test implementation, and code refactoring, and a document by
  its kind's best practice and the document refactoring best practice. [P3.6, P3.1]\
  Intent: making and refactoring stay apart, as their practice has it, every part of the pull
  request, what was made for speed among it, meets the practices once it's whole, and the user
  tries what the deliverables do, which a refactoring keeps.
- The refactorer handing back as a point, for the user to decide, each change that would alter
  what a deliverable does for its people or what it means, and each large gap in a part that no
  best practice has ever been applied to. [P3.5, P2.1]\
  Intent: what the work does and means stays the user's, and the refactoring makes only what
  keeps it.
- A new fixer for each Fix, with only what the mend needs, confirming what holds the same way
  before the mend and after it. [P3.4]\
  Intent: the fixer mends what went wrong, and breaks nothing that held.
- The pull request reviewed whole by a new inspector in the inspection's task, each finding taken
  in as a task and mended by a new fixer, with no refactoring after it. [P3.2, P1.3]\
  Intent: the pull request is in step with the repository, holds only what its purpose needs,
  and leaves nothing behind, before anyone else reviews it, and a mend changes only what its
  finding names.
- The user's try taken by /rn:ty or /rn:gm: in the requirements once its task is made, and in
  development and tests once its tasks are done, the work standing in that stage until /rn:ty
  gives the approval that ends it. [P8.6, P8.4]\
  Intent: the word that ends each try comes only from the user's own command, what the work asks
  for is settled before the design rests on it, and what it does before the refactoring and the
  inspection take it whole.
- A stop taken from /rn:dn or the user's words, and a pick-up from /rn:up. [S2]\
  Intent: the user stops and goes on at the moment they choose, and new work never asks about
  old work.
- A cancel taken from the user's words once they confirm what goes, such as the pull request, the
  branch, or the worktree, removed by the orchestrator. [S3]\
  Intent: a cancel can't be undone, so only the user starts it, and only what they confirm goes.
- A stop that lets the orchestrator's write of the steering end, then stops each role, and
  commits and pushes the work, what a role left half made as work in progress. [P6.2]\
  Intent: a pick-up reads a whole steering and goes on from what was half made, and GitHub keeps
  the work so far as well as the user's computer.
- Each deliverable of the target put in its place and its end shape by the first task that makes it,
  each part that a later task makes marked `TODO(rn@ccpm):`, and filled by the tasks after it.
  [P1.2]\
  Intent: the work heads for the target from the start, what the user meets first leads what's built
  under it, each task's end passes the repository's checks, and the marks left show what's missing.
- The hand-over for the try of whether the work is enough, and the end, refused while a line that
  the work adds holds a `TODO(rn@ccpm):` mark. [P6.1]\
  Intent: no part still to make reaches the user's try or the merge unseen, and a plain `TODO:` that
  someone else wrote, such as one in a library that a build brings in, stops neither.
- Each role's result checked by the hook before the role ends, the role kept going until it
  holds. [P5.3]\
  Intent: the role mends its own result, and the orchestrator starts no role again.
- Each approval prompt of an act, in bypassPermissions in a conversation that runs rn, turned down
  by the hook, the agent told to write the act so that it meets what the prompt guards against,
  or else to ask for it and go on, and never to reach it by another route, as
  [the rule of asking for what lies outside the work](../../.claude/rules/plugin-development.md#asking-for-what-lies-outside-the-work)
  asks. [P2.1, P5.3]\
  Intent: the work runs on while the user is away, and stops for them only where an act can't meet
  what its prompt guards against, while the prompt stays where it's how the user decides, in any
  other mode, or where rn doesn't answer for the work, in a conversation that doesn't run rn.\
  Over: the agent told to do the act another way that needs no approval, as that escapes what the
  prompt guards against; only an rm's prompt turned down, as any other prompt holds the work up the
  same way; a set number of tries before the agent asks, as a hook can't count an agent's tries;
  the act allowed by the hook, as it reads a command before the shell expands its variables, and
  can't tell whether one in an rm is empty; a script of rn's that deletes in the agent's place, as
  it gets the path after the shell expands it, which brings the danger back.
- The work committed and pushed by the orchestrator at each role's end, and at each other end of a
  purpose, such as the aim agreed, the hand-over, or a stop, in the repository's shape of commits.
  [P6.1]\
  Intent: each commit says one thing done, the branch holds the latest Round of each task under
  way for a pick-up to go on from, and nothing the work makes lies only on the user's computer.
- A trial of the worktree as it stands, its changes not yet committed with it. [P3.2]\
  Intent: the evaluator tries what the worktree holds as its people would get it, with nothing
  that hangs on when the orchestrator commits.

### Sequences

#### S1: the need the user picked, through the basic flow, in their hands

The sequences below draw S1 in the basic flow's order. Each stage's sequence runs only where the
work's flow takes the stage. The first sequence runs at every stage, and the last, the end, runs
once the flow's last stage ends, while the work stands with its flow over until the merge. The note
on the scripts marks each write after which the stage may end.

##### At every stage

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant H as hook
  participant S as scripts
  participant W as a role at work
  participant GH as git and GitHub
  opt a role ends [P6.1]
    O->>S: gives the whole plan, made again from the work's facts (Steering, Task) [P4.1]
    Note over S: moves the work on to its flow's next stage where no task of the stage is open and each approval it waits for is kept [P8.4]
    O->>GH: commits and pushes the work (Steering, Round, Fix, Deliverable) [P6.1]
  end
  opt the user asks a question [P2.7]
    U->>O: the question [P2.7]
    O->>U: the answer, with why [P2.7]
  end
  opt Claude Code would ask the user to approve a role's act [P2.1]
    H->>W: turns the prompt down [P5.3]
    opt the act can't be written to meet what the prompt guards against [P2.1]
      W-->>O: asks for the act, with what it does and why [P2.1]
      O->>U: the act, weighed [P4.1]
      U->>O: decides [P2.1]
    end
  end
```

##### The hearing

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant S as scripts
  participant X as search subagent
  participant GH as git and GitHub
  U->>O: /rn:up [S1]
  opt the branch isn't one for the work [P7.1]
    O->>U: what to do, with a recommendation [P2.1]
    U->>O: decides [P7.1]
  end
  O->>U: asks what it can help with [S1]
  U->>O: the request, an issue's number or their own words [S1]
  O->>S: starts the work in the hearing (Steering, Stage) [P8.3]
  opt the request names an issue [S1]
    O->>GH: reads the issue and its comments (Opportunity) [S1]
  end
  O->>X: has it search what the request rests on and reaches, and the ways to meet it [P1.5, P5.1]
  X-->>O: what it found, each way checked [P1.5]
  O->>U: asks what they've settled [P2.5]
  U->>O: what they've settled [P2.5]
  loop until what's settled delivers the goal [P2.5]
    O->>U: one question, with a recommendation [P2.5]
    U->>O: decides [P2.5]
    opt the talk goes beyond what the search covered [P1.5]
      O->>X: has it search again [P1.5]
      X-->>O: what it found [P1.5]
    end
  end
  O->>U: the basic flow, with the stages it recommends and why [P8.1]
  U->>O: the stages the work takes [P8.2]
  loop until the user gives their word on the aim and the flow [P8.4]
    O->>U: the aim, the tree weighed from the request, the plan, and the flow [P2.3]
    U->>O: their word on them, or what to change [P2.5]
  end
  O->>S: takes in the aim, the tree weighed from the request, the plan, the flow, and the user's approval of them (Steering, Opportunity, Solution, Task, Stage, Approval) [P1.4, P8.2, P8.5]
  Note over S: moves the work on to its flow's next stage where no task of the stage is open and each approval it waits for is kept [P8.4]
  O->>GH: commits, pushes, and opens the draft pull request [P6.1, P7.2]
```

##### The requirements

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant H as hook
  participant S as scripts
  participant G as generator
  participant F as fixer
  O->>S: starts a Round of the requirements' task (Task, Deliverable, Round) [P5.3]
  O->>G: starts one (Steering, Deliverable, Best practice) [P5.1]
  loop each point the user's purpose leaves open [P2.1]
    G-->>O: the point (Round) [P4.1]
    O->>U: the point, with a recommendation [P2.1]
    U->>O: decides [P2.1]
    O->>G: the answer, word for word [P2.1]
  end
  G-->>O: ends, with the architecture, and the prototype where the user chose one (Round, Deliverable) [P1.6]
  H->>S: checks the result, and leaves the task open for the user (Round, Steering) [P3.2]
  loop until the user agrees that the requirements meet what they ask [P8.6]
    O->>U: the architecture, and the prototype with how to try it (Deliverable) [P3.2]
    U->>O: /rn:ty, or /rn:gm with what to change [P8.6]
    alt /rn:gm [P1.3]
      O->>S: starts a Fix, with the problem in the user's words (Fix) [P4.1]
      O->>F: starts one (Fix) [P5.1]
      F-->>O: ends, with the architecture and the prototype mended, or with a point (Fix) [P5.2]
    else /rn:ty [P8.6]
      O->>S: takes in their approval, which closes the task (Approval, Task, Round, Fix) [P8.5]
      Note over S: moves the work on to its flow's next stage where no task of the stage is open and each approval it waits for is kept [P8.4]
    end
  end
```

##### The design, and development and tests

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant H as hook
  participant S as scripts
  participant G as generator
  participant E as evaluator
  participant F as fixer
  loop each task of the stage [P8.2]
    loop each Round, until each condition is good or the limit is reached [P3.1]
      O->>S: starts a Round of the task (Task, Deliverable, Round) [P5.3]
      O->>G: starts one (Steering, Deliverable, Best practice) [P5.1]
      loop each point the user's purpose leaves open [P2.1]
        G-->>O: the point (Round) [P4.1]
        O->>U: the point, with a recommendation [P2.1]
        U->>O: decides [P2.1]
        O->>G: the answer, word for word [P2.1]
      end
      G-->>O: ends, with the deliverable made by its best practice (Round, Deliverable) [P3.1]
      H->>S: checks the result (Round, Steering) [P5.3]
      O->>E: starts one (Deliverable, Best practice, Solution) [P3.2]
      E->>S: clones the worktree as it stands [P3.2]
      E-->>O: ends, with each condition judged as its people would (Round) [P3.2]
      alt nothing to weigh [P5.3]
        H->>S: closes the task as completed (Steering, Task, Round, Fix) [P5.3]
      else a condition short [P3.3]
        H->>S: hands the task to the orchestrator (Steering) [P5.3]
        O->>S: takes in the remedies and the task's next step (Round, Steering, Task) [P3.3]
      end
    end
    opt what the Rounds leave at the limit [P3.3]
      O->>S: takes in whether to mend it now (Steering) [P4.1]
      opt a mend now [P1.3]
        O->>S: starts a Fix (Fix) [P6.1]
        O->>F: starts one (Fix, Deliverable, Best practice, Steering) [P5.1]
        F-->>O: ends, with what held confirmed before and after the mend, or with a point (Fix) [P3.4]
      end
    end
    O->>U: what was done, the stage, and the tasks left [P2.3]
    opt a deliverable the user chose to see [P2.6]
      O->>U: the deliverable (Deliverable) [P2.6]
      U->>O: their word on it [P2.6]
      O->>S: takes in their approval of it (Approval) [P8.5]
    end
    Note over S: moves the work on to its flow's next stage where no task of the stage is open and each approval it waits for is kept [P8.4]
  end
```

##### Development and tests: the user's try

The try runs within development and tests, once its tasks are done, and the work stands in that
stage until the user's approval that the work is enough.

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant S as scripts
  participant F as fixer
  O->>S: hands the work over for the try (Steering) [P6.1]
  loop until the user says it's enough [P8.6]
    O->>U: what it does and doesn't yet, and how to try it (Solution) [P8.6]
    U->>O: /rn:ty, or /rn:gm with what to change [P8.6]
    alt /rn:gm [P1.3]
      O->>S: takes in the remedy as a task of the stage (Steering, Task) [P4.1]
      alt a mend now [P1.3]
        O->>S: starts a Fix, with the problem in the user's words (Fix) [P6.1]
        O->>F: starts one (Fix) [P5.1]
        F-->>O: ends, mended or with a point (Fix) [P5.2]
      else the task made in Rounds [P3.1]
        Note over O,S: the task's Rounds run as in the design, and development and tests, above [P3.1]
      end
    else /rn:ty [P8.6]
      O->>S: takes in their approval that the work is enough (Approval) [P8.5]
      Note over S: moves the work on to its flow's next stage where no task of the stage is open and each approval it waits for is kept [P8.4]
    end
  end
```

##### The refactoring

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant H as hook
  participant S as scripts
  participant R as refactorer
  loop each kind of deliverable in the pull request [P3.6]
    O->>S: starts the kind's task, in a new Round (Task, Round) [P5.3]
    O->>R: starts one (Deliverable, Best practice) [P3.6]
    R-->>O: ends, with what AI writes too much of and what is peculiar to AI cleared, or a point (Round) [P3.5]
    opt a point [P3.5]
      O->>U: the point, with a recommendation [P2.1]
      U->>O: decides [P3.5]
      O->>R: the answer, word for word [P2.1]
      R-->>O: ends (Round) [P5.2]
    end
    H->>S: closes the task (Steering, Task, Round) [P5.3]
    Note over S: moves the work on to its flow's next stage where no task of the stage is open and each approval it waits for is kept [P8.4]
  end
```

##### The inspection

```mermaid
sequenceDiagram
  participant O as orchestrator
  participant S as scripts
  participant F as fixer
  participant I as inspector
  O->>S: starts the review's task, in a new Round (Task, Round) [P5.3]
  O->>I: starts one [P3.2]
  I-->>O: ends, with each finding (Round) [P5.2]
  O->>S: takes in each finding as a task, and closes the review's task (Steering, Task) [P4.1]
  loop each finding [P3.2]
    O->>S: starts a Fix, with the finding in the inspector's words (Fix) [P1.3]
    O->>F: starts one (Fix) [P1.3]
    F-->>O: ends, mended or with a point (Fix) [P5.2]
  end
  Note over S: moves the work on to its flow's next stage where no task of the stage is open and each approval it waits for is kept [P8.4]
```

##### The end

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant S as scripts
  participant GH as git and GitHub
  Note over S: keeps the work's flow as over from its last stage's end on (Steering, Stage) [P8.3]
  opt a need left [P2.2]
    O->>U: the need reached, and a proposal for each need left (Opportunity) [P2.2]
    U->>O: decides, for each, now or an issue [P2.2]
  end
  opt a need to make now [P1.1]
    O->>S: takes in its solution as the target, which starts its flow at a hearing (Steering, Solution, Stage) [P8.1]
    Note over O,S: its hearing and its flow run as above [P8.2]
  end
  O->>GH: opens an issue for each need kept (Opportunity) [P2.2]
  O->>U: each issue, and the merge proposed [P2.3]
  U->>GH: marks the pull request ready, and merges [P7.2]
```

#### S2: the work stopped, and picked up later

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant S as scripts
  participant W as each other role at work
  participant GH as git and GitHub
  U->>O: /rn:dn, or asks to stop [S2]
  O->>W: stops it, once the orchestrator's write of the steering ends [P6.2]
  O->>GH: commits and pushes the work, what a role left half made as work in progress (Steering, Round, Fix) [P6.2]
  O->>U: where it stopped, and what waits for the user [P2.3]
  Note over U,O: Later, in any conversation
  U->>O: /rn:up on the work's branch [S2]
  O->>S: finds the work by the branch and its pull request (Steering) [P6.1]
  opt more than one fits [S2]
    O->>U: asks which to go on with [P2.1]
    U->>O: answers [S2]
  end
  O->>S: reads where the work stands, and what's due (Steering, Stage, Approval, Round, Fix) [P8.3]
  opt the steering names another version of rn [P5.2]
    O->>S: catches the work up to this rn, with the user where it's theirs, such as a flow for a work that has none (Steering, Stage) [P5.2, P8.2]
  end
  O->>U: the flow, the stage or that the flow is over, and what waits for the user, such as a need left or the merge [P2.3, P8.3]
  opt a Round or a Fix under way [P6.1]
    O->>W: starts a new one from its files (Round, Fix) [P6.1]
  end
```

#### S3: the work called off

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant W as each role at work
  participant GH as git and GitHub
  U->>O: asks to call the work off [S3]
  O->>U: what would go, to confirm [P2.1]
  U->>O: confirms [S3]
  O->>W: stops it [S3]
  O->>GH: removes what the user confirmed, such as the pull request, the branch, or the worktree [S3]
  O->>U: what went, and what couldn't, with why [P2.3]
```

### Deployment

![rn's deployment](images/deployment.svg)

The user installs rn as [the README](../../plugins/rn/README.md#installation) says, and types
`/rn:up` on the branch they want the work on.

Strategies:

- The work where rn is started, the orchestrator asking the user what to do where the branch
  isn't one for the work. [P7.1]\
  Intent: the user chooses where the work lies with the tools they use, and no case of it lies in
  a prompt or a script.
- The pull request opened as a draft, which the user marks ready. [P7.2]\
  Intent: nobody reviews or merges the work before the user has seen it checked whole.

### Directory structure

```text
plugins/rn/                        what Claude Code installs for the user
├── skills/                        each command's entry, pointing to the orchestrator
├── agents/                        each role's start
├── hooks/
└── domain/
    ├── orchestrator.md            each event's steps
    ├── generator.md
    ├── evaluator.md
    ├── fixer.md
    ├── refactorer.md
    ├── inspector.md
    ├── references/                how a maker and an evaluator use a best practice
    ├── schemas/                   the form of the steering and of each role's result
    ├── best-practices/            rn's best practice of each kind
    └── scripts/                   each step with one right result, as a role runs it
        ├── role                   the hook's script as a role ends
        └── permission             the hook's script on an approval prompt

dev/rn/                            what only rn's developers use
└── tests/unit/                    the unit tests of rn's code

<worktree>/.rn/                    rn's folder in the user's repository, on the work's branch
├── best-practices/<kind>/         the repository's own best practice of a kind
└── <yyyymmdd>-<slug>/             the folder of one piece of work
    ├── steering.json              the steering
    ├── closed.json                each task closed
    └── tasks/<id>/                each Round and each Fix of a task under way
```

## Test strategy

| Check | Test target | Kind | When | Exit criteria or measure |
|---|---|---|---|---|
| Lint | Parts | Quality | During the work | 0 findings. |
| Static analysis | Parts | Quality | During the work | 0 findings. |
| Complexity analysis | Parts | Quality | During the work | Each limit of a function, such as its nesting, branches, returns, arguments, and statements, at the default of the tool that checks it. |
| Unit testing | Parts | Quality | During the work | Every case passes. |
| Code coverage | Parts | Quality | During the work | Every statement (C0) and branch (C1) of rn's code run by a test. |
| Scenario testing | Product | Quality | At stages | The user's E2E run of a real request reaches its result with no stop that a fault caused. |
| Installation testing | Product | Quality | Apart from the work, as it installs rn as ccpm's marketplace lists it, which changes only at a release | The README's commands install rn in a fresh home, as Claude Code's own commands update and uninstall a plugin. |
| Configuration testing | Product | Quality | During the work | Every case passes on Python 3.9 and on the newest Python. |
| Conformance and compliance testing | Product | Quality | During the work | Claude Code's strict check of the plugin finds 0 faults. |
