# rn architecture

## User stories

- S1: the user wants what they asked for, as they mean it, working for the one need they agree to
  first, early, asking in their own words, and to decide what happens to each need left.
- S2: the user wants to stop rn's work and go on with it later, in any conversation, losing nothing.
- S3: the user wants to call rn's work off and have nothing of it stay on their computer or on
  GitHub.

## Solution strategy

### Principles

rn builds each deliverable up from only what its people need to reach their aim soonest, and cuts
everything else thoroughly.

- P1: the goal reached earliest
  - P1.1: each piece of work aims at one need, the one the user agrees to first.
  - P1.2: the least that runs, through every kind of deliverable that the need takes, goes to the
    user before anything more is made, after only the deliverables they chose to see first.
  - P1.3: a mend of a problem, once weighed, starts at once, with no new Rounds.
  - P1.4: the hearing, the tree, and the questions grow with what the request leaves open: a
    request whose state wanted is settled takes few questions, and its tree is one branch.
- P2: the user as one who uses it
  - P2.1: the user is asked only what the request and their words leave open, in plain words with
    a recommendation and why.
  - P2.2: each need that the user or the issue named stays on the list, and only the user decides
    what happens to it.
  - P2.3: each message to the user has one shape: what was done, with how far the work is to the
    try, then what they do now, one question with numbered options or what to try, and nothing of
    rn's insides, so that they see where the work is and give feedback at once.
  - P2.4: rn talks in the user's language and writes in the repository's, asking only where they
    disagree.
  - P2.5: the user settles the work with rn in talk, starting from what they've already settled:
    what they want to do or try, the deliverables it takes, and what each deliverable's best
    practice leaves open, only the decisions settled kept.
  - P2.7: a question of the user's gets an answer with why, and changes nothing until their words
    ask for a change.
  - P2.6: the user sees each deliverable they choose as soon as it's made, before more rests on
    it.
- P3: best practices in full
  - P3.1: each deliverable meets every necessary condition of its kind's best practice before the
    user touches it.
  - P3.5: once the user says the target is enough, and not before, the pull request, taken whole,
    meets every necessary condition of the best practices of its design, its tests, its code, and
    its documents before its inspection, by the least change where one isn't met, keeping what
    each part does and means for its people; a change of what a part does or means, or a remaking
    of a part that no best practice reached when it was made, is the user's to decide; and a mend of
    what the inspection finds ends with no refactoring.
  - P3.2: before the user, each deliverable is tried by one who didn't make it, with only what its
    people have.
  - P3.3: remaking has a limit, and what it leaves is weighed like any other fact, the user's
    only where a mend would change a decision of theirs.
  - P3.4: a mend confirms, the same way before it and after it, that what was there still holds.
- P4: one measure of what a deliverable's people need to reach their aim soonest
  - P4.1: each fact that would change what the work aims at is weighed by one shared measure,
    before it does, by the one who holds the talk and reads what was made.
- P5: each role on its own work
  - P5.1: leading, making, judging, mending, refactoring, and inspecting are separate roles,
    each started with only what its work needs, and the one who leads weighs what the work aims
    at.
  - P5.2: each part of the work's record has one writer.
  - P5.3: a step that has one right result is done the same way each time, without a role's
    judgment, and what must hold every time is held by a hook.
- P6: nothing lost on a stop
  - P6.1: the work's state lives in files on its branch, so that it goes on from any conversation.
  - P6.2: a stop lets each record being written end whole before the work halts.
- P7: the user's repository left as it was
  - P7.1: each piece of work lies where the user starts it, on a branch for the work, and rn
    makes a branch or a worktree only on their words.
  - P7.2: the ready mark and the merge stay the user's.

### Concept model

![rn's concepts](images/concept-model.svg)

- Steering\
  Holds what the work aims at, the tasks to it, and the decisions of its talk, for each judgment
  and each pick-up. Its form is [its schema](../../plugins/rn/domain/schemas/steering.schema.json)'s.
- Opportunity\
  A need, pain point, or desire, in the words of those who have it, which the user picks or leaves,
  and which breaks into smaller ones until each is small enough to solve.
- Solution\
  What its people do and get once the opportunity is met, with the assumptions they test once it's
  in their hands.
- Task\
  One thing to do for the solution that the work aims at, which changes one deliverable, or
  refactors the files of one kind that the pull request changes, and goes once it's done.
- Deliverable\
  One file or folder that the work makes for the people, of one kind.
- Best practice\
  The field's established way to make one kind of deliverable, and its conditions, which making,
  judging, and refactoring stand on.
- Round\
  One making of a deliverable, judged by one who didn't make it, or one refactoring of the pull
  request's deliverables of one kind.
- Fix\
  One mend of a deliverable whose Rounds are over, to a problem once weighed. It holds
  the problem in the words that raised it, and what the mend gave.

Strategies:

- The steering written by scripts alone, from the aim that the orchestrator weighed and from each
  role's result. [P5.2]\
  Intent: no part of the record has two writers, and the work's standing moves the same way at
  each event.
- Each need kept on the opportunity solution tree, as its people see it with no means in it, a
  small request one branch, and the solution agreed to first marked as the work's target.
  [P2.2, P1.4]\
  Intent: no need is dropped without the user's say, each part of the work serves the outcome
  through the tree, and the work knows which solution it serves.
- The tasks planned back from the target, first to last, and changed by the orchestrator as the
  work shows what the solution takes, each going once it's done. [P1.2]\
  Intent: the work puts the least that runs in the user's hands before it makes more, and the
  steering holds only what's left.
- Each deliverable that the user wants to see once it's made kept as a decision, and shown to them
  once its task goes, before the next starts. [P2.6]\
  Intent: what rests on it waits for their word, from any conversation.
- The target's stage, once no task is left, kept on the target itself as trying while it's in the
  user's hands, enough once they say so, refactored once its refactoring ends, and inspected
  once the inspector passed it. [P6.1]\
  Intent: the work's files alone say what waits for the user, and a new target, holding no stage,
  is handed over anew with nothing to compare.
- The refactoring of the pull request whole kept as tasks that the orchestrator takes in once the
  target is enough: one for each kind of deliverable that the pull request changes, with tests
  counted under code. Each task names its files, each file of the pull request but the work's
  records in exactly one, a file of no kind of its own, such as a schema, under general, and takes
  the best practices that the refactorer's strategy gives its kind. The orchestrator marks the
  target refactored once every one has closed, and the script refuses a refactor best practice
  given to a task before the target is enough. [P3.5]\
  Intent: the work's files alone say that the refactoring waits before the inspection, the
  refactoring reaches each file once, and no part made before the target is enough takes a
  refactoring that a later task or mend would throw away.\
  Over: one task for the whole pull request, as code takes five best practices and each other kind
  two, so a refactorer of every kind at once would hold each kind's practices in one context; the
  tasks left alone saying it, as an enough target with none left reads the same before the
  refactoring as after it; a mark of the refactoring under way, as each other stage marks a step
  done.
- Each decision of the work's talk kept in a line. [P2.1]\
  Intent: no conversation asks it again.
- Each remedy that a Round's judgment brings kept as a decision of the work. [P3.3]\
  Intent: the next Round and each later mend rest on what was weighed.
- Each task's next role kept in the steering, said by the orchestrator where its weighing
  decides it, and by the hook where nothing is to weigh, a new task where its solution changed.
  A task that the orchestrator weighs as holding closed as completed, with no role started. [P5.2]\
  Intent: the steering alone says what comes next, nothing outside it keeps a deliverable on a
  dropped solution, and the record shows as completed each task whose deliverable holds.
- Each task named by an id that the script gives in order and never gives again, its place in the
  steering's list its order of work, and each task closed, completed or canceled, moved to its own
  record. [P5.2]\
  Intent: a task's words, its Rounds' folder, and its record name one task, as a deliverable that
  spans many files, or one that two tasks make in turn, has no one path to name it by.
- Each task's Rounds and Fixes kept on the branch while the task is under way, however many tasks
  run at once, and removed for good once the task is completed or canceled. [P7]\
  Intent: whoever reviews the pull request reads only what the work changed, as no step reads the
  Rounds and Fixes of a task that has closed.
- The version of rn that the work is caught up to kept in the steering, written by the aim alone,
  and a work of another version brought into this rn's form before any step, then caught up to
  this rn whole on /rn:up. [P5.2]\
  Intent: the user updates rn between conversations for what the new one does, and the work goes
  on from where it stopped as this rn would have made it.
- What the Rounds leave at the limit weighed by the orchestrator, mended by a fixer or left, the
  script refusing a Round past it. [P3.3]\
  Intent: the user is asked only what's theirs to decide.
- Each Fix kept beside the deliverable's Rounds, with the problem in the words that raised it.
  [P6.1]\
  Intent: a pick-up finds a Fix under way and starts it again on the same problem.

### Components

![rn's components](images/components.svg)

- orchestrator (prompt)\
  Leads the work to the need the user agreed to, as the user's one contact, and keeps what the
  work aims at to what a deliverable's people need to reach their aim soonest, with every need
  named kept for the user to decide.
- references (document)\
  Hold how a maker and an evaluator use a best practice.
- generator (prompt)\
  Makes a deliverable with which its people reach their aim, by its kind's best practice.
- evaluator (prompt)\
  Checks, as the people, whether a deliverable reaches their aim.
- fixer (prompt)\
  Mends a deliverable whose Rounds are over, to a problem once weighed.
- refactorer (prompt)\
  Refactors, across the pull request whole, the deliverables of one kind by the best practices of
  their design, tests, code, and documents, keeping what each does for its people.
- inspector (prompt)\
  Reviews the work's pull request as its author would before asking for review.
- scripts (script)\
  Does each step that has one right result, and alone writes where the work stands.
- hook (hook)\
  Holds what must hold every time. Once a role ends, checks the role's result and moves the role's
  own task on by that result. Where Claude Code, in bypassPermissions, would ask the user to approve
  an act in a conversation that runs rn, turns the prompt down with a message for the agent: write
  the same act so that it meets what the prompt guards against, or ask for it. Each of the two runs
  a script of its own, as each changes for its own reasons.

Strategies:

- Each command only an entry point, pointing to the orchestrator's steps for each event. [P5.1]\
  Intent: every event reaches the one role that hands it on.
- The main conversation as the orchestrator, which starts and stops each other role. [P5.1]\
  Intent: the user talks with one role through the work.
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
- Each problem with a deliverable whose Rounds are over weighed by the orchestrator, then handed to
  a new fixer. [P1.3]\
  Intent: the mend changes only what was weighed, and starts without new Rounds, so that a small
  mend, such as a rename, costs the work no more than the mend itself.
- The hearing held as talk from what the user has already settled, then the goal, the
  deliverables it takes, and each necessary condition of their best practices that the goal leaves
  open, one question at a time with a recommendation, each fact looked up by the orchestrator, not
  asked, and each decision kept only where the goal can't be reached without it. [P2.5, P1.4]\
  Intent: a user who comes with much of the work decided gives it at once, and what they haven't
  thought through is drawn out, so that only the decisions the goal needs fix the work's direction,
  before anything is made.
- Each best practice naming no other kind as what it rests on. [P3.1]\
  Intent: each best practice serves alone.
- Each question of the user's answered by the orchestrator from the steering, the deliverables,
  and the Rounds of the tasks under way, before anything is weighed. [P2.7]\
  Intent: the user talks a point through with the one who can answer why, and nothing is remade
  on a question they only asked.
- What changes named as the files where they exist, and as the rough deliverables where they don't
  yet, each with whether the user wants to see it once it's made. [P2.5, P2.6]\
  Intent: the user knows what the work touches, and sees early each deliverable whose rework
  would cost most if it came all at the end.
- Each search, for the files a request bears on or the ways to make a need, handed by the
  orchestrator to a subagent that checks each way's license, upkeep, open issues, and standing
  before it's offered. [P5.1]\
  Intent: the orchestrator's context holds the talk and the work, and the user picks only among
  ways that hold.
- The orchestrator putting the purpose before rn's steps and scripts, and having the writer of a
  part set right what stands in its way. [P2.1]\
  Intent: no detour that only rn's insides make reaches the user.
- Each deliverable given the kind of its best practice, rn's or one that the repository keeps at
  `.rn/best-practices/<kind>/`, the repository's first; where none exists, a best practice of its
  kind made first by the meta kind, recommended, or the general kind. [P3.1]\
  Intent: what's made holds the quality its kind needs, the repository's later work makes the
  same kind the same way, and a deliverable of no known kind still holds what every deliverable
  needs.
- Each opportunity shown numbered in the user's words, and the first recommended with its
  grounds, where the tree has more than one. [P2.1]\
  Intent: the user judges only which need brings them closest to what they're after.
- The languages proposed once at the start and kept as the user's decisions. [P2.4]\
  Intent: the user reads rn in their own language, and others read the repository in its own.
- One generator and one evaluator for each Round, the evaluator judging each condition that one
  trial reaches. [P3.2]\
  Intent: the people's use is one act, so it's tried once and judged whole.
- The evaluator given the deliverable and its best practice, never what rn meant. [P3.2]\
  Intent: it meets only what the people would meet.
- A new refactorer for each refactoring task, with no evaluator, given the pull request whole, the
  work's decisions, and the best practices of its kind: for code with its tests, software-design,
  test-design, code, test-implementation, and refactor-code; for each other kind, a prompt,
  general, and meta among them, its own and refactor-doc. It changes only the files its task
  names, only where a necessary condition isn't met, by the least change, and confirms that code
  does what it did by its unit tests and end-to-end tests. It drops a restatement or a duplicate
  from a document only where its fact stays elsewhere, and lists each fact it dropped. A change of
  what a part does or means, or a large gap in a part that no best practice reached when it was
  made, it hands back as a point. A task's Rounds and each Fix end with no refactoring. [P3.5]\
  Intent: making and refactoring stay apart, as their practice has it; a refactoring that sees the
  pull request whole finds the needless structure, the tests that test nothing worth testing, and
  the parts that no one needs, which mends pile up across it; the work between the first making
  and the target found enough goes fast; and what the user tried still holds, as each part met its
  kind's best practice once when it was made, so a refactoring that changes the least keeps what
  each part does, and a document, which no test checks, keeps each fact.\
  Over: a refactoring after each task's Rounds, or after a mend that changes a deliverable's shape,
  as each later task or mend that changes the same part throws it away, and none looks across the
  pull request.
- A new fixer for each Fix, with only the deliverable, its best practice, the work's decisions,
  and the problem in its own words. It confirms what holds in one way before the mend and after
  it. [P3.4]\
  Intent: the fixer mends what went wrong, and breaks nothing that held.
- The pull request reviewed whole by a new inspector once its refactoring ends. [P3.2]\
  Intent: the pull request is in step with the repository, holds only what its purpose needs,
  and leaves nothing behind, before anyone else reviews it.
- Each step that has one right result done by a script that the role runs. [P5.3]\
  Intent: each role spends its judgment and its context only where a step needs them.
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
- Each deliverable of the target put in its place and its end shape by the first task, each part
  that a later task makes marked `TODO(rn@ccpm):`, and filled by the tasks after it. [P1.2]\
  Intent: the work heads for the target from the start, what the user meets first leads what's
  built under it, each task's end passes the repository's checks, and the marks left show what's
  missing.
- The hand-over and the end refused by `steering mark` while a line that the work adds holds a
  `TODO(rn@ccpm):` mark. [P6.1]\
  Intent: no part still to make reaches the user's try or the merge unseen, and a plain `TODO:`
  that someone else wrote, such as one in a library that a build brings in, stops neither.
- Each role's result checked against its schema by the hook before the role ends, the role kept
  going until it holds, and the work it served found by the result's path that the role names
  last. [P5.3]\
  Intent: the role mends its own result, the orchestrator starts no role again, and the hook
  meets only that work, as Claude Code tells it nothing else of which work the role served.
- Each approval prompt in bypassPermissions turned down by the hook, with a message for the
  agent to write the same act so that it meets what the prompt guards against, such as an rm with
  each path written out or each variable in the path guarded so that the shell stops on an empty
  one, and never to reach the act by another tool or route that the prompt doesn't see. Where the
  agent can't write the act so, the message tells it not to do it, to ask for it, saying what it
  would do and why, and to go on with the rest of the work, as
  [the rule of asking for what lies outside the work](../../.claude/rules/plugin-development.md#asking-for-what-lies-outside-the-work)
  asks of each of rn's roles. The hook turns down the prompt of each of rn's roles, and of each
  agent in a conversation that runs rn, the main conversation among them. A conversation runs rn
  once the user or an AI started rn in it by /rn:up, as its record shows. Claude Code shows the
  prompt as before in any mode other than bypassPermissions, and in a conversation that doesn't
  run rn. It shows as before a question to the user by design too, such as one that asks them to
  pick an option or to approve a plan. [P2.1, P5.3]\
  Intent: the work runs on while the user is away, and stops for the user only where the act
  can't meet what its prompt guards against. Any agent of the work that waits on a prompt holds
  the work up until the user comes back, whether a role, the orchestrator, or a subagent that the
  orchestrator starts, such as one for a search. Each agent still does the act it meant to do,
  checked against what the prompt guards against, or asks for it in the conversation, where the
  user grants it in a moment, and goes on with the rest. The user reads the conversation, while a
  prompt waits unseen. In bypassPermissions the user chose to let each act run unasked, while in
  any other mode the prompt is how the user decides. A conversation that doesn't run rn keeps its
  prompts, as rn's hook runs in every conversation of each user who installs rn, and rn answers
  only for its own work.\
  Over: the hook telling the agent to do the act another way that needs no approval, as a way
  round, such as another tool that reaches the same file, escapes what the prompt guards against,
  and leaves the work checked on other terms than its purpose set; the hook turning down only an
  rm's prompt, as a prompt of any other act holds the work up the same way; the hook letting the
  agent try a set number of times before it asks, as a hook can't count an agent's tries; the hook
  allowing the act itself, as it reads a command before the shell expands its variables, and
  can't tell whether one in an rm is empty; a script of rn's that deletes in the agent's place, as
  the script gets the path after the shell expands it, and so brings back the danger that the
  prompt guards against.
- The work committed and pushed by the orchestrator at each role's end, and at each other end of a
  purpose, such as the aim agreed, the hand-over, or a stop, in the repository's shape of commits.
  [P6.1]\
  Intent: each commit says one thing done, the branch holds the latest Round of each task under
  way for a pick-up to go on from, and nothing the work makes lies only on the user's computer.
- A trial of the worktree as it stands, its changes not yet committed with it. [P3.2]\
  Intent: the evaluator tries what the worktree holds as its people would get it, with nothing
  that hangs on when the orchestrator commits.

### Sequences

#### S1: the least that runs for the picked need, in the user's hands

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant H as hook
  participant S as scripts
  participant G as generator
  participant E as evaluator
  participant F as fixer
  participant R as refactorer
  participant I as inspector
  U->>O: /rn:up on a branch that holds no work of its own [S1]
  opt the branch it's started on isn't one for the work, such as the default branch [P7.1]
    O->>U: what to do, with a recommendation [P2.1]
    U->>O: answers, and rn makes a branch or a worktree only where they ask for one [P7.1]
  end
  O->>U: asks what it can help with, an issue's number or a few words [S1]
  U->>O: what they want, in their own words [S1]
  O->>O: reads the issue it names, and has a subagent search the repository and the ways to make it [P5.1]
  O->>O: weighs the request by the measure of what a deliverable's people need to reach their aim soonest, the tree one branch where the request settles the state wanted [P1.4]
  O->>U: asks what they've already settled of what they want to do or try, and how [P2.5]
  U->>O: what they've settled, if any [P2.5]
  loop the goal, then the deliverables, then what each best practice leaves open, until what's settled delivers the goal [P2.5]
    O->>U: one question, with its recommendation and why, each fact looked up first [P2.5]
    U->>O: decides [P2.5]
  end
  O->>S: makes the work's folder where it's started, and takes in the aim: the tree with its target, the tasks planned back from it, each deliverable the user would see before what rests on it, and the decisions (Steering, Opportunity, Solution, Task) [P5.2]
  O->>O: commits and pushes it, and opens the draft pull request in the repository's shape [P6.1, P7.2]
  opt the user asks a question, at any point [P2.7]
    U->>O: the question, in their own words [P2.7]
    O->>U: the answer with why, from the steering, the deliverables, and the Rounds of the tasks under way, changing nothing [P2.7]
  end
  loop each task, first to last, the orchestrator adding and dropping tasks as the work shows what the solution takes [P1.2]
    Note over O,R: at each role's end, the orchestrator commits and pushes the work in the draft pull request, so the branch holds the latest Round of each task under way [P6.1]
    loop each Round, until each condition is good or the limit is reached [P3.1]
      O->>S: starts the task's next role, as the steering names it, in a new Round (Task, Deliverable, Round) [P5.3]
      O->>G: starts one with the steering, the deliverable, and its best practice (Deliverable, Best practice) [P5.1]
      alt a point the user's purpose leaves open [P2.1]
        G-->>O: the point, for the orchestrator to weigh or leave to the user (Round) [P4.1]
      else
        G->>G: makes it by every necessary condition of its kind's best practice, by the work's decisions [P3.1]
        opt in bypassPermissions, Claude Code would ask the user to approve an act of the generator, as of any agent of the work [P2.1]
          H->>G: turns the prompt down, telling it to write the same act so that it meets what the prompt guards against, and never to reach the act by another tool or route, and where it can't, to ask for it and go on [P5.3]
          alt the same act can be written so [P2.1]
            G->>G: writes it so, does it, and goes on [P2.1]
          else it can't [P2.1]
            G->>G: leaves the act undone, goes on with the rest, and asks for it in its reply, saying what it would do and why [P2.1]
          end
        end
        G-->>O: ends, with the Round written (Round) [P5.2]
        H->>S: checks the result against its schema, and moves the task on to its evaluator (Round, Steering) [P5.3]
        opt the generator's reply asks for an act left undone [P2.1]
          O->>U: what the act would do and why, weighed first, for the user to decide in the conversation [P4.1]
          U->>O: decides [P2.1]
        end
        O->>E: starts one with the deliverable and what it judges by, the outcome and the target solution among it (Round, Best practice) [P3.2]
        E->>S: makes a folder of the people's starting state, a clone of the worktree as it stands [P3.2]
        E->>E: tries it there as its people would, and names for each condition what's good or what would make it good [P3.2]
        E-->>O: ends, with the Round judged (Round) [P5.2]
        H->>S: moves the task on to the orchestrator's weighing of what was found, where there is any (Steering) [P5.3]
        O->>S: weighs the judged Round, and takes in each remedy that the measure keeps as a decision, and what the task takes next (Round, Steering) [P3.3]
      end
    end
    opt what the Rounds leave at the limit [P3.3]
      O->>S: weighs what the people would still meet, and takes in whether to mend it now as a decision, the user's first where a mend would change a decision of theirs (Steering) [P4.1]
      opt a mend now [P1.3]
        O->>S: starts the Fix, with the problem in the words that raised it (Fix) [P6.1]
        O->>F: starts one with the Fix, the deliverable, its best practice, and the work's decisions (Fix) [P5.1]
        F->>F: confirms that what's there holds, mends the least, and confirms again the same way [P3.4]
        F-->>O: ends, mended, or with a point for the orchestrator to weigh (Fix) [P5.2]
      end
    end
    alt the evaluator found nothing to weigh [P5.3]
      H->>S: closes the task as completed, with its Rounds and Fixes, and starts no role (Steering, Task, Round, Fix) [P5.3]
    else the orchestrator's weighing finds the Round holding [P5.2]
      O->>S: gives the task completed, which closes it as completed, with its Rounds and Fixes, and starts no role (Steering, Task, Round, Fix) [P5.2]
    end
    O->>O: commits and pushes it in the draft pull request [P6.1]
    O->>U: what was done, the tasks left, and each change to them with why [P2.3]
    opt a deliverable the user chose to see [P2.6]
      O->>U: the deliverable, and the next task waits for their word [P2.6]
    end
  end
  O->>S: marks the work trying, refused while a part marked TODO is left (Steering) [P6.1]
  loop until the user says it's enough [P2.1]
    O->>U: what it does, what it doesn't do yet, how to try it, and each assumption to test [P1.2]
    U->>O: /rn:ty, or /rn:gm with what to change [P2.1]
    alt /rn:gm with what to change [P1.3]
      O->>S: weighs the problem against the deliverable, and takes in the remedy as a task (Steering, Task) [P4.1]
      opt a mend now [P1.3]
        O->>S: starts the Fix, with the problem in the user's words (Fix) [P6.1]
        O->>F: starts one with the Fix (Fix) [P5.1]
        F-->>O: ends, mended, or with a point for the orchestrator to weigh (Fix) [P5.2]
      end
    else /rn:ty [P2.1]
      O->>S: marks the work enough (Steering) [P5.2]
    end
  end
  O->>S: takes in a refactoring task for each kind of deliverable that the pull request changes, naming its files, with the best practices of its kind (Steering, Task) [P3.5]
  loop each refactoring task [P3.5]
    loop each Round, until the deliverables of its kind are refactored [P3.5]
      O->>S: starts the task's refactorer in a new Round (Task, Round) [P5.3]
      O->>R: starts one with the pull request whole, the work's decisions, and the best practices of its kind (Deliverable, Best practice) [P3.5]
      alt a point that the work's decisions leave open [P2.1]
        R-->>O: the point, for the orchestrator to weigh or leave to the user (Round) [P4.1]
        opt it would change a decision of the user's, what a part does or means, or a part that no best practice reached [P3.3, P3.5]
          O->>U: the point, with a recommendation and why [P2.1]
          U->>O: decides [P2.1]
        end
        O->>S: weighs it, and takes in what settles it as a decision, the task's refactorer next (Steering) [P4.1]
      else
        R->>R: refactors each file that its task names by the least change, keeping what each does and means for its people [P3.5]
        R-->>O: ends, refactored, with each fact it dropped from a document (Round) [P5.2]
        H->>S: checks the result against its schema, and closes the task as completed, with its Rounds, and starts no role (Steering, Task, Round) [P5.3]
        O->>U: each fact dropped from a document [P3.5]
      end
    end
    O->>O: commits and pushes it in the draft pull request [P6.1]
  end
  O->>S: marks the work refactored (Steering) [P6.1]
  O->>I: starts one with the worktree [P3.2]
  I-->>O: ends, with each finding [P5.2]
  opt a finding [P3.2]
    O->>S: weighs it as a problem with the deliverable whose file it is, and starts its Fix, with the finding in the inspector's words (Fix) [P1.3]
    O->>F: starts one with the Fix, the deliverable, its best practice, and the work's decisions (Fix) [P5.1]
    F->>F: confirms that what's there holds, mends the least, and confirms again the same way, with no refactoring [P3.4, P3.5]
    F-->>O: ends, mended, or with a point for the orchestrator to weigh (Fix) [P5.2]
  end
  O->>S: marks the work inspected (Steering) [P6.1]
  opt a need left [P2.2]
    O->>U: the need reached, and which needs left to make now or keep in an issue, with a proposal for each [P2.2]
    U->>O: answers [P2.2]
  end
  opt a need to make now [P1.1]
    O->>S: takes in its solution as the target, with its tasks, handed over, refactored, and inspected anew (Steering, Solution, Task) [P1.2]
    Note over O,I: the tasks go as the first target's did, each Round on the added part [P3.1], and once the user says the new target is enough, the pull request is refactored whole anew before its inspection [P3.5]
  end
  O->>S: opens an issue for each need kept, in its own words [P2.2]
  O->>U: each issue opened, and the merge proposed [P2.3]
  U->>U: marks the pull request ready, and merges [P7.2]
```

#### S2: the work stopped, and picked up later

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant S as scripts
  participant W as each other role at work
  U->>O: /rn:dn, or asks to stop for now [S2]
  O->>O: lets its write of the steering end, as it stays whole [P6.2]
  O->>W: stops it [S2]
  O->>O: commits and pushes what the work has made (Steering, Round, Fix) [P6.2]
  O->>U: where it stopped, and what waits for the user [P2.3]
  Note over U,O: Later, in any conversation
  U->>O: /rn:up on the branch that holds the work [S2]
  O->>S: lists each piece of work in the worktree, and finds the one it's started for by the branch and its pull request (Steering) [P6.1]
  opt more than one fits [S2]
    O->>U: asks which piece of work to go on with [P2.1]
    U->>O: answers [S2]
  end
  O->>S: reads the steering whole, and lists what's due from the work's files, a task, the try, or the inspection (Steering, Round, Fix) [P6.1]
  opt the steering names another version of rn [P5.2]
    O->>S: catches the work up to this rn whole, with the user where it's theirs, and takes it in by the aim (Steering) [P5.2]
  end
  O->>U: where it picks up, and what waits for the user [P2.3]
  opt a Round or a Fix under way [P6.1]
    O->>W: starts a new one from its files [P6.1]
  end
```

#### S3: the work called off

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant S as scripts
  U->>O: asks to call the work off [S3]
  O->>U: what goes, such as the pull request, the branch, or the worktree, to confirm [P2.1]
  U->>O: confirms [S3]
  O->>O: stops each role at work [S3]
  O->>O: removes what the user confirmed, by gh and git [S3]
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
├── skills/                        /rn:up, /rn:dn, /rn:ty, and /rn:gm, each pointing to the orchestrator
├── agents/                        each role's start
├── hooks/                         the hook that checks each role's result once it ends, and turns down each approval prompt in bypassPermissions in a conversation that runs rn
└── domain/
    ├── orchestrator.md            each event's own steps, then those that every event shares
    ├── generator.md               what the generator does
    ├── evaluator.md               what the evaluator does
    ├── fixer.md                   what the fixer does
    ├── refactorer.md              what the refactorer does
    ├── inspector.md               what the inspector does
    ├── references/                how a maker and an evaluator use a best practice
    ├── schemas/                   the form of the steering and of each role's result
    ├── best-practices/            rn's best practice of each kind
    └── scripts/                   each step with one right result, as a role runs it
        ├── role                   once a role ends, checks its result and moves its task on, run by the hook as `role ended`
        └── permission             the decision on an approval prompt, run by the hook as `permission requested`

dev/rn/                            what only rn's developers use
└── tests/unit/                    the unit tests of rn's code

<worktree>/.rn/                    what rn writes on the work's branch, in the work's worktree
└── <yyyymmdd>-<slug>/             the folder of one piece of work
    ├── steering.json              the steering
    ├── closed.json                each task closed, completed or canceled, in the order it closed
    └── tasks/<id>/                each Round and each Fix of a task under way, in the order made
```

## Test strategy

A real request that the user puts through rn is the end-to-end check. A test at a higher level than the unit tests is added
only for a fault that such a request found and that a test should have caught before it, or for
an operation that can't be undone.

| Check | Test target | Kind | When | Exit criteria or measure |
|---|---|---|---|---|
| Lint | Parts | Quality | During the work | 0 findings. |
| Static analysis | Parts | Quality | During the work | 0 findings of mismatched types, copied code, or import cycles. |
| Complexity analysis | Parts | Quality | During the work | Per function, McCabe 10, cognitive 15, 6 returns, 12 branches, 5 arguments, 50 statements at most. |
| Unit testing | Parts | Quality | During the work | A case for each class of input that an interface's contract treats apart, and every case passes. |
| Code coverage | Parts | Quality | During the work | 100% statement (C0) and branch (C1) coverage. |
| Scenario testing | Product | Quality | Apart from the work | A real request that the user puts through rn brings the walking skeleton to their hands, with no stop that a fault caused. |
| Installation testing | Product | Quality | Apart from the work | Once ccpm's marketplace lists rn, it installs alone by the README's commands in a fresh home. |
| Configuration testing | Product | Quality | During the work | Every case passes on Python 3.9 and on the newest Python. |
| Conformance and compliance testing | Product | Quality | During the work | Claude Code's strict check of the plugin passes. |
