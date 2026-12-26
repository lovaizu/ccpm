# rn architecture

## User stories

- S1: the user wants the deliverable they mean, in their hands for the one need they pick, so that
  its people can use it for what they're after.
- S2: the user wants to choose which stages of development their work goes through, such as
  starting from a design they already hold, or trying a first working version before the rest is
  made.
- S3: the user wants to know, at any moment and in any conversation, where in its development their
  work stands.
- S4: the user wants to stop the work and go on with it later, in any conversation, losing nothing.
- S5: the user wants to call the work off, keeping only what they choose of it.
- S6: the user wants what rn makes first for speed, such as a first working version, to end up as
  well designed as the rest of the work, and free of anything that adds nothing.
- S7: the user wants to leave long work to rn, with each piece that gets finished carrying the work
  on, so that nothing stands still for hours or is made twice.

## Solution strategy

### Principles

rn builds each deliverable up from only what its people need to reach their aim soonest, through
the stages of development that the user chooses for the work, and cuts everything else.

- P1: the goal reached earliest
  - P1.1: each piece of work aims at one need that the user picks, and at one way of meeting it,
    its target.
  - P1.2: the least that runs, through every kind of deliverable that the need takes, reaches the
    user before more is made.
  - P1.3: the first making of a deliverable puts it in its place in the shape it ends in, and marks
    each part still to make until it's made.
  - P1.4: each need that the user or their request names stays for the user to decide: made now,
    or kept in an issue.
- P2: the user decides what's theirs
  - P2.1: rn asks the user only what their purpose leaves open, one question at a time, each
    question with the answer it recommends and the reason for that answer, and one that proposes a
    change also with what was weighed of it, briefly.
  - P2.2: rn looks up each fact itself, and shows the user each fact that the work rests on.
  - P2.3: a question from the user gets its answer with why, and changes nothing.
  - P2.4: the user's word that what they tried is right or enough counts only when they give it
    themselves.
  - P2.5: the language that rn talks in and the one it writes the work in are settled with the user
    first, and hold for every conversation on the work, down to the words that show the user where
    the work stands.
  - P2.6: a point that only the user can settle reaches them as the one who raised it put it. The
    user's answer to it, and their word on what's wrong with a deliverable, reach the role that goes
    on or mends only as what the user meant, never as said. rn puts what the user meant into clear
    words by the purpose, the intent, and the decisions, with what that role needs to know of the
    talk.
  - P2.7: an approval that would stop the work until the user comes back is turned down, and the
    one who needs it asks for it while the work goes on.
  - P2.8: the ready mark and the merge of the work's pull request stay the user's.
- P3: best practices in full
  - P3.1: each deliverable meets every necessary condition of its kind's best practice, while
    staying the least that does.
  - P3.2: a deliverable of a kind that no best practice holds gets one made first where the user
    agrees, kept in their repository for its later work.
  - P3.3: a best practice of a kind that the user's repository keeps comes before rn's own.
  - P3.4: a deliverable goes on to its next step only once it passes the checks that the
    repository runs before a push.
- P4: read by those who didn't make it
  - P4.1: where the user isn't the first to read a deliverable whole, one who didn't make it first
    tries it as its people would, with only what they have.
  - P4.2: a trial says what the people get once the deliverable is good, never how to make it.
  - P4.3: a deliverable is made again on its trials only a limited number of times, and each
    shortfall that they leave is mended on its own.
- P5: each fork weighed by the user's purpose
  - P5.1: each result, problem, and finding is weighed by the user's purpose before anything is
    done on it, and so is each change by whoever makes or proposes it: whose problem it solves, how
    much better off they get, and whether the problem still holds; what it reaches; what differs
    from now, and whether that meets the purpose; and any new problem, with how it's avoided. The
    weighing leads to the change that the purpose needs, and is never a ground to leave it undone.
    A change that the purpose needs in no form, such as one whose problem no longer holds or whose
    people would gain next to nothing, isn't made or proposed, and where the user asked for it, they
    hear so with what shows it, and decide.
  - P5.2: a problem with a deliverable whose making is over is mended on its own, by the least
    change, at once, while a fault that a run of a prompt showed has the prompt designed again, once
    the user agrees to the fix.
  - P5.3: the user agrees at the hearing to the work's purpose, what they want to do by it, and to
    its intent, why they want it, and only their word changes either.
  - P5.4: the work goes on from its purpose and from only the choices that bring it closer to that
    purpose as the facts stand now, and drops each choice that the deliverables already carry out or
    that no longer serves, leaving the course that the work took to the history of its branch.
  - P5.5: the work goes on from each of the user's answers and pieces of feedback put into clear
    words, as the purpose, the intent, a choice that brings the work closer, or what one
    deliverable alone rests on, with like choices joined into one.
  - P5.6: rn makes, mends, and refactors each deliverable by the purpose, the choices that hold
    now, and what that deliverable alone rests on, and mends it by the problem raised too.
  - P5.7: what's over, which is a need once it's met or the user keeps it in an issue, a way of
    meeting a need once it's set aside, and a step of the work once it ends, leaves what the work
    goes on from and is kept apart from it, while a need not made stays there until the user decides
    on it.
  - P5.8: what one deliverable alone rests on is kept with the step of the work that makes it and
    leaves with it, so that the choices hold only what the work beyond that step turns on.
- P6: value first, refactoring after
  - P6.1: a deliverable is refactored for a person to read and change only once what it does for
    its people has settled.
  - P6.2: refactoring clears what an AI writes too much of, and what is peculiar to an AI.
  - P6.3: refactoring keeps what a deliverable does for its people and what it means, and hands
    each change that would alter either to the user.
  - P6.4: refactoring hands the user each large gap that it finds in a part that no best practice
    has ever been applied to.
- P7: nothing lost while the work stops or goes on
  - P7.1: the work's records lie in its files on its branch, from which any conversation goes on.
  - P7.2: each end of a purpose, such as a role's result, an agreed aim, or a stop, reaches the
    remote at once.
  - P7.3: a role that a stop leaves without its result starts again on what it left half made.
  - P7.4: each record that this version of rn writes has one writer.
  - P7.5: records that another version of rn wrote are brought into this version's form before the
    work goes on.
  - P7.6: each result that the work doesn't go on from reaches the one who leads the work at once,
    with why, and with how the work can go on.
  - P7.7: a change to what's left to do keeps each making, trial, and mend under way that it neither
    closes nor replaces with another.
  - P7.8: each step of the work that such a change closes, and each making, trial, or mend under way
    that it ends, is named at once to the one who leads the work.
  - P7.9: a step of the work closes as done only once a role has given a result in it, which can be
    a point that only the user can settle.
- P8: one flow for each work, and where the work stands always shown
  - P8.1: rn proposes the basic flow of six stages, in this order: hearing, requirements, design,
    development and tests, refactoring, and inspection.
  - P8.2: at the hearing, the user chooses which of the other stages their work takes, and the
    hearing with the stages they choose, in the basic flow's order, is the work's own flow.
  - P8.3: a target added to the work after its inspection takes a flow chosen anew at a hearing of
    its own, in the place of the flow that ended.
  - P8.4: the work's own flow, and the stage where the work stands in it, are kept in the work's
    files, where the user, rn, and any conversation that picks the work up read them.
  - P8.5: one piece of work, on one branch with one pull request, takes its flow whole, and work
    that spans several pull requests stays the user's to lead.
- P9: each stage held until the word it waits on
  - P9.1: the hearing waits on the user's agreement to what the work aims at and to its flow.
  - P9.2: the design and the refactoring wait on no word of the user's.
  - P9.3: the requirements, with a prototype or not, wait on the user's word that what's asked is
    right, as they are the architecture's first reader, and development and tests on their word
    that the work is enough, as the user tries the work in each.
  - P9.4: the work stands in development and tests while the user tries whether it's enough.
  - P9.5: the inspection waits on its pass, given once a review of the pull request leaves nothing
    to mend.
  - P9.6: the work moves to the next stage of its flow once nothing is left to make or mend in the
    stage and the word it waits on is given, and at no other time.
  - P9.7: a mend found after its stage ended is made in the stage where the work stands, as the
    work never moves back.
- P10: what each stage makes
  - P10.1: the requirements make the architecture and, where something is unknown, a prototype
    that the work keeps and grows into the product, together, with the user as their first reader.
  - P10.2: a mend reaches each deliverable of the work that lays out what it changes, such as the
    architecture and the prototype alike in the requirements, and the architecture, the software
    design, and the test design where a change asked in development and tests departs from them.
  - P10.3: the design makes the software design and the test design, and development and tests
    build what they lay out.
  - P10.4: wherever the flow made a prototype before the design, what the work asks of the design
    names each of the prototype's files on the work's branch, the design takes their code into the
    software design and the test design, and development and tests bring that code to what they lay
    out.
  - P10.5: the refactoring goes over the whole pull request, refactoring each kind of deliverable by
    every best practice that made it, once the stage before it in the flow ends.
  - P10.6: the inspection's findings are mended one by one, with no refactoring after each mend.
- P11: the user's repository as they keep it
  - P11.1: rn changes the user's files only on the work's branch, and makes a branch or a worktree
    only when the user asks.
  - P11.2: the work's records lie in one folder of the repository named after rn, and what a run
    uses only while it runs lies outside the repository.
  - P11.3: calling the work off removes only what the user confirms.

### Concept model

![rn's concepts: the work's plan and where it stands](images/concepts-work.svg)

![rn's concepts: how a task makes its deliverables](images/concepts-task.svg)

- Work\
  One request of the user's that rn carries out, on one branch with one pull request.
- Steering\
  What the work aims at and why, what's left to do for it, and the decisions that bring it closer
  now, from which any conversation goes on.
- Closed record\
  What's over in the work, kept apart from what it goes on from: each opportunity that was met
  or that the user kept in an issue, each solution that was set aside, under its opportunity, and
  each task that closed.
- Purpose\
  What the user wants to do by the work, with their intent, why they want to do it, a sentence
  each. It isn't the outcome, what the work's people get. Each decision is weighed against it, and
  it's the ground on which a role meets a case that no decision names.
- Outcome\
  What the work's people get once it's done, behind the user's first words, in the people's terms,
  which each opportunity and solution serves.
- Opportunity\
  A need, a pain point, or a desire of the outcome's people, in their words, which stays for the
  user to decide until it's met or kept in an issue.
- Solution\
  A way of meeting an opportunity, with the assumptions that its people test once it's in their
  hands. The one that the work aims at is its target.
- Decision\
  A choice that brings the work closer to its purpose as the facts stand now, and that the work
  beyond any one task turns on, such as what the work leaves unchanged or never takes on where the
  plan turns on it, in clear words that may join several of the user's answers. No conversation asks
  it again while it holds.
- Flow\
  The stages that the user chose at a hearing, in the basic flow's order, and the one where the
  work stands, with each stage's name in the language of the talk. It holds the hearing alone until
  the user agrees to a target, and is that target's from then on.
- Stage\
  One of the basic flow's six, holding what's left to make or mend in it and the word it waits on.
- Sign-off\
  The word that ends a stage that waits on one: the user's agreement, their word on what they tried
  or read, or the inspection's pass.
- Task\
  What to make, mend, or refactor in a stage: one deliverable or more, each by the best practice
  of its kind, with what they alone rest on.
- Deliverable\
  A file, or the files of one part, that the work makes in the user's repository for its people,
  such as a README or code.
- Best practice\
  What practitioners of a kind of deliverable know: who it's for and what they achieve, the
  conditions that bring them there, and the form it takes.
- Round\
  One making, trial, or refactoring of a task's deliverables, kept until its task closes.
- Fix\
  One mend of a task's deliverables to a problem.
- Problem\
  What's wrong with a deliverable. It holds what the user meant, in clear words, or a review's
  finding or what the trials left, in the words that raised it.
- Result\
  What a Round or a Fix ended with: what was made, the trial's answer on each condition, or a point.
- Point\
  A question that only the user can settle. It comes with the answer it recommends, and why, and
  where it proposes a change, with what was weighed of the change, briefly. The user's answer goes
  back to the one who asked as what the user meant, in clear words.
- Trial copy\
  A throwaway copy of the user's repository, without the work's records, in which a deliverable is
  tried as its people would meet it.

Strategies:

- The flow, the stage where the work stands, and each sign-off are kept in the steering, beside
  what the work aims at and its tasks. [P8.4]\
  Intent: one record answers where the work stands and what's due in it, for any conversation.\
  Over: a file of their own, as a stop between the writes of two files would leave the two files
  naming different stages. Over: a label of the pull request, as anyone with access to the
  repository can change a label, so no part of rn could hold the work in its stage.
- The work's steering begins as its hearing starts, its flow holding the hearing alone until the
  user chooses the other stages. [P8.4]\
  Intent: any conversation reads where the work stands, and picks it up, from the first question
  on.\
  Over: making it once the user agrees to the aim, as a stop during the hearing would leave nothing
  for another conversation to pick up.
- A sign-off is a record of the work, never only words in the talk. [P9.6]\
  Intent: the work stays in its stage until its word comes, whichever conversation runs it.\
  Over: the talk alone, which a stop loses, as does a compacted conversation.
- Each task belongs to one stage of the flow. [P9.6]\
  Intent: whether a stage holds anything left to make or mend reads from the steering alone.
- A target added after the inspection comes with a flow of its own, which its hearing opens with
  the hearing alone, as the work's first does, in the place of the flow that ended. [P8.3]\
  Intent: each target goes through the stages that its own hearing chose, and where the work stands
  shows the hearing waiting on the user's agreement.\
  Over: keeping the ended flow beside the new one, as the record would then hold a flow that no
  part of rn reads again.
- The steering keeps the work's purpose, what the user wants to do by it, and its intent, why they
  want it, a sentence each, and changes them only once the user agrees to the change. The
  orchestrator gives them in the aim once the user agrees to them, as no script can tell an aim
  that carries the user's word from one that doesn't. Until then the steering holds no purpose, and
  once the user agrees to it, the orchestrator weighs each decision of the hearing by it. What the
  work leaves unchanged or never takes on goes to the decisions where the plan turns on it. [P5.3]\
  Intent: every conversation weighs each decision against the same purpose, the user's own, and
  meets a case that no decision names by what the user wants to do and why.\
  Over: the outcome alone, as the outcome says what the work's people get, but not what the user
  wants to do by the work or why, so decisions weighed by it alone pile up with nothing saying what
  each serves. Over: an intent of what the work leaves unchanged and never takes on, as intent
  commonly means why, so a conversation that writes it fills it with scope and means, and a list
  of bounds weighs no decision by why the user wants the work.
- The steering holds only the decisions that bring the work closer to its purpose now. Each aim
  gives the whole list again, weighed by the purpose, and leaves out each decision that the
  deliverables carry out or that no longer serves. A decision left out stays in the steering's
  history on the work's branch. [P5.4]\
  Intent: a conversation that picks the work up reads only what it judges by now, however many
  turns the work takes, with no word from the user that the steering grew.\
  Over: the decisions as a store of all that the talk settled, as a store keeps each decision after
  it stops bearing on the work, so the decisions pile up even under a rule to keep only those that
  still hold. Over: a cap on the number of decisions, as a count made the target keeps or drops a
  decision by the count, not by what it serves.
- What's over leaves the steering for the closed record. The orchestrator names in the aim each
  opportunity that's met or that the user keeps in an issue, which leaves whole, and each solution
  that's set aside, which leaves alone while its opportunity stays, and steering moves them. A task
  leaves as it closes. The opportunity that the work aims at stays until a new target takes its
  place, as the flow is that target's. [P5.7]\
  Intent: a conversation that picks the work up reads in the tree only what's still to decide or to
  do, however many targets the work takes, and still finds what left it where it needs to.\
  Over: the tree keeping every opportunity and solution, as the tree of one work of rn's doubled
  over three targets with needs already met and a solution set aside.
- The steering keeps with each task what the task's deliverables alone rest on, and it goes to the
  closed record with the task. At the hearing it stands among the decisions until the aim that gives
  the tasks moves it to its task. Whether a later task mends or refactors the same deliverable, the
  orchestrator gives the task what of it still holds, in the aim that gives the task before it
  starts, and reads it in the closed record where the earlier task has closed. [P5.8]\
  Intent: the decisions stay few as deliverables are made, while whoever makes, mends, or refactors
  one still does it as the user decided.\
  Over: keeping it among the decisions, as each deliverable then adds to what every conversation
  judges by, though it bears on that deliverable alone.
- The orchestrator gives the user's answers and feedback to the steering only once it has put them
  into clear words, as the purpose, the intent, a decision, or what one task's deliverables alone
  rest on, each decision joined with those like it into one that holds them all. [P5.5]\
  Intent: the next conversation judges by what the user meant, which the orchestrator puts into
  words for them, and the decisions stay few as the talk goes on.\
  Over: a journal of the user's words as they said them and of the work's course, apart from the
  steering, as the user's words as said are noise to whoever judges by them, and keeping them
  leaves the putting into words undone.
- The orchestrator puts the user's Problem and the user's answer to a role's point into clear
  words before a role gets them. The Problem stays with its Fix, where the fixer reads it. The
  answer goes to the role that asked, in its conversation, and no Round keeps it. The part of the
  answer that the work goes on from goes to the steering too, as S1 shows. [P2.6, P5.5]\
  Intent: a role mends or goes on as the user means, while what every conversation judges by stays
  clear and few.\
  Over: the user's words as said, as they're the user's loose talk to the orchestrator, never meant
  as instructions to a role, so a role that lacks the talk behind them would take a passing word as
  an order.
- steering reads a steering that an older rn wrote with no flow, on each read whatever the version
  it names, as holding the flow hearing, given, › development and tests › inspection, the older
  rn's course: standing in development and tests where tasks remain or the target is in the user's
  hands, in the inspection where the user said it's enough, and at the flow's end where the
  inspection passed it, with the stages' names in English. At the pickup, while the flow hasn't
  ended, the orchestrator gives the stages' names in the language of the talk. [P7.5]\
  Intent: the work goes on along the course that the older rn led it, in this version's form, with
  where it stands shown from its pickup on, in the language settled with the user, which an older
  rn's records don't hold.\
  Over: going on with no flow, as each part of rn would then keep a second way of leading the work
  that no flow holds. Over: the basic flow whole, as the user would then go through stages that no
  hearing of theirs chose.
- steering reads a steering that an older rn wrote with no purpose as one that awaits its purpose
  while its flow hasn't ended, and at the pickup the orchestrator proposes it to the user from the
  work's outcome and decisions. Once the flow has ended, the work awaits none, and a new target's
  hearing has the user agree to it. [P5.3, P7.5, P8.3]\
  Intent: the work goes on weighed by a purpose that the user gave their word to, as only their
  word sets it, and rn asks the user only for a purpose that the work still judges by and its
  steering records.\
  Over: steering deriving the purpose from the outcome, as the purpose would then be one that the
  user never agreed to. Over: proposing it once the flow has ended, as an ended work judges nothing
  more by it, and steering takes no aim that would record it.
- steering takes a task that names a refactor to its refactorer once its trial finds it good, in
  any stage, while in a flow only the refactoring's tasks name one. [P7.5]\
  Intent: a task that an older rn's record holds part way goes on along that rn's course, which
  refactored each task's deliverables once they settled.\
  Over: taking the path out, as such a task would then close with what it made never refactored.
- Each record is JSON in the form of its schema, checked by a script on each read. [P7.4]\
  Intent: a record out of its form stops the step that reads it, before anything builds on it.\
  Over: a Markdown record, as no script can check its form.
- Each record names the version of rn whose form it holds. [P7.5]\
  Intent: a version of rn knows to bring the records of another into its own form.

### Components

![rn's components: the orchestrator and its roles](images/components-roles.svg)

![rn's components: the scripts and the hooks](images/components-scripts.svg)

- commands (skills)\
  Carry the user's word into the work: a start or a pickup, a stop, an enough, and a change, the
  last two from the user's own typing alone.
- orchestrator (prompt, in the main conversation)\
  Leads the user's work in their place as they would lead it, as their one contact.
- generator (prompt, subagent)\
  Answers for each Round of a deliverable bringing its people to their aim by its kind's best
  practice.
- evaluator (prompt, subagent)\
  Answers for a deliverable as its people meet it.
- fixer (prompt, subagent)\
  Answers for a weighed mend of a deliverable landing at once.
- refactorer (prompt, subagent)\
  Answers for the deliverables of one kind across the pull request being easy for a person to read
  and change, while they do for their people all they did.
- inspector (prompt, subagent)\
  Answers for the pull request being one that its author would ask others to review.
- steering (script)\
  Answers for the work's record, and for where the work stands in its flow.
- repository (script)\
  Answers for where the work and its trial copies lie in the user's repository and on the system.
- role-ended hook (hook, script)\
  Holds each role until its result is whole, hands the result on, and answers for the orchestrator
  hearing of each result that steering doesn't take.
- permission hook (hook, script)\
  Keeps the work running while the user is away.

Strategies:

- steering alone moves the work to the next stage of its flow, once nothing is left to make or
  mend in the stage and the word it waits on is given, at whichever write meets that condition.
  [P9.6]\
  Intent: one part decides where the work stands, so no two parts tell different stages.\
  Over: the orchestrator moving the work by its own judgment, as an instruction is advice to an AI,
  while a script holds on every run, as Claude Code's
  [best practices](https://code.claude.com/docs/en/best-practices) say of hooks.
- steering decides which role a task takes next by its stage: in the requirements, a made Round
  closes the task with no trial; in the design and in development and tests, a trial follows each
  made Round; in the refactoring, the refactorer alone; and in the inspection, the fixer alone.
  [P10.1]\
  Intent: each stage runs only the roles that the user agreed for it.
- steering gives each task's role the best practice of each kind of deliverable that the task
  makes, by its stage: in the requirements, the architecture's, and code's too where the flow keeps
  a prototype; in the design, the software design's and the test design's, in one task; in
  development and tests, code's and the test implementation's; and in the refactoring, those that
  the refactorer gets. [P3.1]\
  Intent: each deliverable is made by its own kind's best practice, whichever task makes it.
- In any stage, a Fix closes its task, with no Round of evaluation and no refactoring after it,
  and the mend goes back to the user where they try or read the work. [P5.2]\
  Intent: a mend lands at once, as the refactoring is a stage of its own that goes over the whole
  pull request.
- steering holds how many times a task is made again on its trials. [P4.3]\
  Intent: making again that brings no remedy comes to an end, and what's left is mended alone.
- steering refuses the user's try of whether the work is enough, and the inspection's pass, while
  a part of the work is still marked to make. [P1.3]\
  Intent: nothing reaches the user as whole while a part of it is missing.
- The commands that carry an enough or a change answer the user's own typing alone. [P2.4]\
  Intent: the user's word that ends a stage is theirs.\
  Over: commands that an AI can call, as an AI that gives out work could then end a stage in the
  user's place.
- The role-ended hook keeps a role going until its result holds the form of its schema, or its
  task has closed, as S7 shows, then hands the result to steering. [P7.4]\
  Intent: no step reads a result out of its form.\
  Over: the role's last message, as no script can check free text.
- The generator, the fixer, and the refactorer read the work's purpose and intent beside its
  decisions in the steering, at the path that steering names with each of their tasks. [P5.6]\
  Intent: a case that no decision names is met as the user means it, while the decisions stay few.
- The orchestrator, the generator, the fixer, and the refactorer each read how a change is weighed
  from one reference that they share, while the evaluator and the inspector, which change nothing,
  don't. [P5.1]\
  Intent: a change is thought through the same way whoever makes or proposes it, before it costs
  the user a question or a mend.\
  Over: the weighing written out in each prompt, as copies of it drift apart. Over: a record of each
  weighing that a script checks, as a script sees only that the record is filled in, not whether the
  change was thought through.
- steering gives the generator, the fixer, and the refactorer what their task's deliverables alone
  rest on as it starts them, and never gives it to the evaluator. [P4.1, P5.6]\
  Intent: each deliverable is made as the user decided, and tried with only what its people have.
- The orchestrator that picks the work up reads the steering whole, its purpose, intent, and
  decisions among it, before it goes on. [P5.4]\
  Intent: the conversation that picks the work up judges as the user means from its first step,
  as what's due names only where the work stands.
- steering writes the work's record under a lock on the work's folder. [P7.4]\
  Intent: writes that come at the same moment, such as the orchestrator's and a role's end, each
  land, none undoing another's.\
  Over: a lock file in the work's folder, as it would go into the pull request.
- The orchestrator runs in the main conversation, and each other role in a subagent of its own.
  [P2.6]\
  Intent: the one who talks with the user puts each point to them, and each role meets its job
  with nothing from another in its context.\
  Over: the orchestrator in a subagent, as only the main conversation can ask the user, by Claude
  Code's [subagents](https://code.claude.com/docs/en/sub-agents). Over: one agent that makes and
  judges, as a maker reads what it meant, not what it wrote.
- The evaluator tries the deliverable in a trial copy that repository makes. [P4.1]\
  Intent: the trial meets only what the deliverable's people have.\
  Over: the work's worktree, as a trial there would change the deliverable and meet the work's
  records.
- A prompt's role-play, its making, and its trial each go to an AI that has neither of the others.
  Before the generator starts, a subagent that the orchestrator starts role-plays the prompt's work,
  and what it wrote down reaches the generator as what the task's deliverables alone rest on. The
  generator designs and makes the prompt. The evaluator forms the hypotheses, verifies each at its
  pinpoint in a new folder of its own, and judges each run's transcript, writing them to `trial.md`
  in the Round's folder, in Markdown, as only the orchestrator reads it, as prose, and no script
  builds on it. The evaluator's last message gives each hypothesis with its pinpoint, what its run's
  transcript showed, and that transcript's path, beside each fault with its cause, as the folder goes
  once a trial finds nothing short. The orchestrator takes the user's try as the prompt's user
  acceptance test, judges its transcript, and gets the user's agreement to a fix, which goes to the
  generator.
  [P2.1, P3.1, P4.1]\
  Intent: what each hands on shows whether its steps were taken, and no mend made for one run's
  case lands without the user's agreement.\
  Over: one AI holding them all, as it skips steps unseen.
- The inspector gets the worktree alone. [P4.1]\
  Intent: it reads the pull request as a reviewer would, from what reached it.
- The refactorer gets the refactor best practice of a deliverable's form with each best practice of
  its kind. [P10.5]\
  Intent: refactoring keeps the form that each kind's template gives.
- The permission hook turns an approval prompt down, in the mode that skips approvals, for a
  conversation that runs rn or one of its roles, and tells the agent how to go on. [P2.7]\
  Intent: the work runs on while the user is away, and what the prompt guards stays guarded.\
  Over: letting the prompt wait, as the work then stops until the user comes back.

### Sequences

#### S1: the deliverable, from the request to the proposed merge

The hearing:

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant R as repository
  participant S as steering
  participant GH as GitHub
  U->>O: asks for what they want, in their words (Opportunity) [S1]
  O->>R: makes the work's place (Work) [P11.2]
  O->>S: gives the aim as it starts, its flow at the hearing with the stages' names (Steering) [P8.4]
  O->>U: proposes the languages to talk and write in (Decision) [P2.5]
  U->>O: settles them (Decision) [P2.5]
  O->>S: gives the aim, with the languages settled, and the stages' names in the language of the talk (Steering) [P2.5]
  loop each point that the user's purpose leaves open [P2.1]
    O->>U: asks one question, with a recommendation and why, and with what was weighed of a change it proposes (Decision) [P2.1]
    U->>O: answers (Decision) [P2.1]
    O->>S: gives the aim, with the answer in clear words, joined with like decisions (Decision) [P5.5]
  end
  opt a deliverable of a kind that no best practice holds [P3.2]
    O->>U: proposes making its best practice first (Best practice) [P3.2]
    U->>O: agrees or declines (Decision) [P3.2]
  end
  Note over U,S: the user chooses the work's flow and agrees to its aim, as S2 shows [S2]
  O->>GH: pushes the work and opens its draft pull request (Work) [P7.2]
```

A task in its stage:

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant S as steering
  participant P as role-play subagent
  participant G as generator
  participant E as evaluator
  participant H as role-ended hook
  participant GH as GitHub
  opt the task makes a prompt [P3.1]
    O->>P: role-plays the prompt's work, before its generator starts (Task) [P3.1]
    P-->>O: gives the facts and the places to judge that it wrote down (Result) [P3.1]
    O->>S: gives the aim, with them as what the task's deliverables alone rest on (Task) [P5.8]
  end
  O->>S: starts the stage's next task (Task) [P8.4]
  S-->>O: names its next role, with what the role is given, the steering's path and what its deliverables alone rest on among it (Round) [P10.1]
  O->>G: makes the Round by the kind's best practice, by the purpose, intent, and decisions read at the steering's path, and by what its deliverables alone rest on (Round) [P5.6]
  G->>G: weighs each change before making it (Deliverable) [P5.1]
  G->>H: ends, naming its result (Result) [P7.4]
  opt the result is out of its form [P7.4]
    H-->>G: keeps it going, saying what's wrong (Result) [P7.4]
  end
  H->>S: hands on the result (Result) [P7.4]
  Note over H,S: any role's result that steering doesn't take reaches the orchestrator as S7 shows [S7]
  G-->>O: gives its result (Result) [P5.1]
  alt the result is a point [P2.6]
    O->>U: puts the point as given (Point) [P2.6]
    U->>O: answers (Point) [P2.6]
    opt the answer settles what the work goes on from [P5.5]
      O->>S: gives the aim, with the answer in clear words, as a decision or with the task whose deliverables alone rest on it (Steering) [P5.8]
    end
    O->>G: gives what the answer means, in clear words (Point) [P2.6]
  else the stage is the design, or development and tests [P4.1]
    O->>E: tries the Round as its people would (Round) [P4.1]
    opt the deliverable is a prompt [P4.1]
      E->>E: forms hypotheses, verifies each at its pinpoint, and writes them to the Round's trial.md (Round) [P4.1]
    end
    E->>H: ends, naming its result (Result) [P7.4]
    H->>S: hands on the result (Result) [P7.4]
    E-->>O: gives its answer on each condition, and for a prompt, what each hypothesis's run showed and each fault with its cause (Result) [P4.2]
    opt the trial finds more to do [P4.2]
      O->>O: weighs the change that each finding asks for (Result) [P5.1]
      opt a run of a prompt showed a fault [P2.1]
        O->>U: gives the facts, their cause, and the fix that mends the cause (Problem) [P2.1]
        U->>O: agrees to a fix (Decision) [P2.1]
      end
      opt a finding's problem holds, and the purpose needs its change [P5.1]
        O->>S: gives the aim, the task made again within its limit, or mended (Steering) [P4.3]
      end
    end
  end
  O->>S: gives the aim, without each decision that the deliverables carry out or that no longer serves (Decision) [P5.4]
  opt an opportunity is met or a solution is set aside [P5.7]
    O->>S: names it in the aim, to leave the steering (Closed record) [P5.7]
  end
  O->>S: asks what's due (Stage) [P8.4]
  opt nothing is left to make or mend in the stage and the word it waits on is given [P9.6]
    S-->>O: names the first task of the next stage (Stage) [P9.6]
  end
  O->>GH: commits and pushes (Work) [P7.2]
```

The user's try, in a stage that waits on their word:

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant S as steering
  participant F as fixer
  participant GH as GitHub
  S-->>O: names the stage's hand-over, as it waits on the user's word (Stage) [P9.3]
  O->>U: hands over what the stage made, with how to check it (Deliverable) [P9.3]
  O->>S: records it as in the user's hands, the work still in its stage (Stage) [P9.4]
  loop until the user gives their word [P9.3]
    alt the user finds something to change [P2.4]
      U->>O: says what to change, in their words (Problem) [S1]
      O->>O: weighs the change asked for (Problem) [P5.1]
      opt the weighing shows that the user's purpose needs the change in no form, or something that the purpose leaves open, such as a new problem that no way of making the change avoids [P2.1, P5.1]
        O->>U: asks one question, with a recommendation and why, and with what was weighed of the change (Decision) [P2.1]
        U->>O: answers, settling what to change, or that nothing changes (Decision) [P2.1]
      end
      opt the user's words change what the work is for [P5.3]
        O->>U: proposes the purpose and intent as changed (Purpose) [P5.3]
        U->>O: agrees (Purpose) [P5.3]
        O->>S: gives the aim, with the purpose and intent as the user agreed to them (Steering) [P5.3]
      end
      opt the user's words bear on how the work goes on, beyond the deliverables to mend [P5.5]
        O->>S: gives the aim, with them in clear words, joined with like decisions (Decision) [P5.5]
      end
      alt a run of a prompt showed the fault [P2.1]
        O->>O: judges the run from its transcript (Problem) [P5.1]
        O->>U: gives the facts, their cause, and the fix that mends the cause (Problem) [P2.1]
        U->>O: agrees to a fix (Decision) [P2.1]
        O->>S: gives the aim, with a new task in this stage whose next role is the prompt's generator (Task) [P9.7]
        Note over O,S: the task goes on as "A task in its stage" shows, its evaluator told the pinpoint to verify again
      else another change is left to make [P5.1]
        O->>S: gives the aim, with a task in this stage to mend it, holding what still holds of what its deliverables alone rest on, with what of the user's words bears on them alone beyond the mend (Task) [P5.8, P9.7]
        O->>S: starts the task, with the problem as the user meant it, in clear words (Problem) [P2.6]
        S-->>O: names the fixer, with its Fix holding the problem, the steering's path, and what its deliverables alone rest on (Fix) [P5.6]
        O->>F: mends it, with each deliverable that lays out what it changes (Fix) [P10.2]
        F->>F: weighs each change before making it (Deliverable) [P5.1]
        F-->>O: gives its result (Result) [P5.2]
        O->>U: hands the mend over (Deliverable) [P5.2]
      end
    else the user asks a question [P2.3]
      U->>O: asks (Decision) [P2.3]
      O-->>U: answers with why, changing nothing (Decision) [P2.3]
    else the user says that what's asked is right, or that the work is enough [P2.4]
      U->>O: gives their word (Sign-off) [P2.4]
      O->>S: records the user's word (Sign-off) [P9.6]
    end
  end
  opt nothing is left to make or mend in the stage and the word it waits on is given [P9.6]
    S-->>O: names the first task of the next stage (Stage) [P9.6]
  end
  O->>GH: commits and pushes (Work) [P7.2]
```

The refactoring, the inspection, and the needs left:

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant S as steering
  participant RF as refactorer
  participant I as inspector
  participant F as fixer
  participant GH as GitHub
  opt nothing is left to make or mend in the stage and the word it waits on is given [P9.6]
    S-->>O: names the first task of the refactoring (Stage) [P10.5]
  end
  loop each kind of deliverable in the pull request [P10.5]
    O->>S: gives the aim, the kind's task holding what still holds of what its deliverables alone rest on (Task) [P5.8]
    O->>S: starts the kind's task of the refactoring (Task) [P10.5]
    S-->>O: names the refactorer, with each best practice of the kind, the steering's path, and what its deliverables alone rest on (Best practice) [P10.5]
    O->>RF: refactors the kind's deliverables across the pull request (Round) [P6.2]
    RF->>RF: weighs each change before making it (Deliverable) [P5.1]
    RF-->>O: gives its result (Result) [P6.3]
    opt a change would alter what a deliverable does or means, or a large gap shows [P6.3]
      O->>U: puts the point as given (Point) [P6.4]
      U->>O: answers (Point) [P2.6]
      opt the answer settles what the work goes on from [P5.5]
        O->>S: gives the aim, with the answer in clear words, as a decision or with the task whose deliverables alone rest on it (Steering) [P5.8]
      end
      O->>RF: gives what the answer means, in clear words (Point) [P2.6]
    end
  end
  opt nothing is left to make or mend in the stage and the word it waits on is given [P9.6]
    S-->>O: names the inspection (Stage) [P9.6]
  end
  loop until a review leaves nothing to mend [P9.5]
    O->>I: reviews the pull request as its author would (Work) [P4.1]
    I-->>O: gives each finding (Problem) [P4.1]
    opt a finding worth mending [P5.1]
      O->>S: gives the aim, with a task to mend it, holding what still holds of what its deliverables alone rest on (Task) [P5.8, P9.7]
      O->>S: starts the task, with the finding in the inspector's words (Problem) [P5.6]
      S-->>O: names the fixer, with its Fix holding the problem, the steering's path, and what its deliverables alone rest on (Fix) [P5.6]
      O->>F: mends it, with no refactoring after (Fix) [P10.6]
      F->>F: weighs each change before making it (Deliverable) [P5.1]
    end
  end
  O->>S: records the inspection's pass (Sign-off) [P9.5]
  opt nothing is left to make or mend in the stage and the word it waits on is given [P9.6]
    S-->>O: names the flow's end (Flow) [P9.6]
  end
  loop each need that the work didn't make [P1.4]
    O->>U: asks whether to make it now or keep it in an issue (Opportunity) [P1.4]
    alt kept [P1.4]
      O->>GH: opens its issue, linking the pull request (Opportunity) [P1.4]
    else made now [P8.3]
      O->>S: gives the aim, opening the new target's flow with the hearing alone, in the place of the ended one (Flow) [P8.3]
      opt the user keeps another need in an issue [P5.7]
        O->>S: names its opportunity in that aim, to leave the steering (Closed record) [P5.7]
      end
      O->>U: hears it as a new target, its flow chosen as S2 shows (Flow) [P8.3]
    end
  end
  O->>U: proposes the merge (Work) [P2.8]
```

Strategies:

- The orchestrator commits and pushes the work at each role's end, and at each other end of a
  purpose. [P7.2]\
  Intent: nothing that rn makes lies only on the user's computer.\
  Over: one push at the work's end, as a stop before it would leave the work on one computer alone.
- Where the user's answer to a role's point settles what the work goes on from, the orchestrator
  gives it to the steering in clear words too, before the role gets the answer in clear words: with
  the task where the task's deliverables alone rest on it, or else as a decision. [P5.5, P5.8]\
  Intent: a stop after the answer, which starts the role again on what it left half made, still
  finds what the user settled.\
  Over: the answer in the role's conversation alone, as a stop ends that conversation.

#### S2: the stages the user chooses

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant S as steering
  O->>U: proposes the basic flow, recommending the stages that the request needs (Flow) [P8.1]
  alt the user already holds what a stage makes, such as an architecture [S2]
    U->>O: starts the flow after that stage (Flow) [P8.2]
  else something about what's asked is unknown [P10.1]
    U->>O: keeps a prototype in the requirements (Flow) [P10.1]
  else the request needs every stage [P8.1]
    U->>O: takes the basic flow whole (Flow) [P8.2]
  end
  O->>U: proposes what the work aims at, its purpose and intent, and its flow (Solution) [P1.1]
  U->>O: agrees (Sign-off) [P9.1]
  O->>S: gives the aim, with the purpose and intent, each decision weighed by them, the work's flow, each stage's name, and each task in its stage with what its deliverables alone rest on (Steering) [P5.3]
  opt the target before this one met its opportunity [P5.7]
    O->>S: names that opportunity in the aim, to leave the steering (Closed record) [P5.7]
  end
  opt nothing is left to make or mend in the stage and the word it waits on is given [P9.6]
    S-->>O: names the first task of the next stage (Stage) [P9.6]
  end
```

#### S3: where the work stands

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant S as steering
  U->>O: asks where the work stands (Stage) [S3]
  O->>S: asks what's due (Stage) [P8.4]
  S-->>O: names the flow and the stage where the work stands, in a line built from the stages' names, and what's due (Stage) [S3]
  O-->>U: answers with that line as given, saying what waits on the user, changing nothing (Stage) [P2.3]
```

Strategies:

- steering answers each ask of what's due with a line for the user that names the work's flow and
  the stage where the work stands, and each message of the orchestrator's to the user carries that
  line as given, and says what waits on the user. [S3]\
  Intent: every message shows the user where the work stands, from an output that a unit test
  checks.\
  Over: the orchestrator naming the stage in its own words, as only its prompt would then hold it,
  which no unit test checks, and a long conversation drops it.
- The aim that gives the work's flow also gives each stage's name in the language of the talk, and
  steering keeps the names with the flow and builds the line from them. [P2.5]\
  Intent: the line reaches the user as steering prints it, in the language settled at the hearing.\
  Over: words that steering holds in one language, as the line would then reach a user who talks
  in another in a language they didn't settle. Over: the orchestrator putting steering's line into
  the language of the talk, as the line would then reach the user in words that no unit test
  checks.
- steering's line joins the flow's stages in order with ` › `, and puts the stage where the work
  stands in square brackets, with no brackets once the flow has ended. [S3]\
  Intent: the user sees the whole flow and where the work stands in it at a glance. The look is the
  user's to judge when they try the work, and may change on their word then.\
  Over: the line naming what waits on the user too, as the message that carries it already says
  so, and the line would then hold words beyond the stages' names.

#### S4: the work stopped, and picked up later

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant RL as roles
  participant S as steering
  participant D as the work's records
  participant GH as GitHub
  participant N as orchestrator, in another conversation
  participant R as repository
  U->>O: stops the work (Work) [S4]
  O->>S: ends its aim first, whole (Steering) [P7.4]
  O->>RL: stops each role (Round) [P7.3]
  O->>GH: commits what's half made as work in progress, and pushes (Work) [P7.2]
  U->>N: picks the work up on its branch (Work) [S4]
  N->>R: lists the works that the worktree holds (Work) [P7.1]
  R-->>N: names each (Work) [P7.1]
  opt more than one fits the branch [P2.1]
    N->>U: asks which (Work) [P2.1]
    U->>N: names it (Work) [P2.1]
  end
  N->>S: asks what's due (Stage) [P8.4]
  opt another version of rn wrote the records [P7.5]
    S->>D: reads each into this version's form, an older rn's work with no flow into its course (Steering) [P7.5]
    opt a record still out of this version's form [P7.5]
      S-->>N: names each record out of this version's form (Steering) [P7.5]
      N->>D: brings each into this version's form (Steering) [P7.5]
      N->>S: asks what's due again (Stage) [P7.5]
    end
  end
  S-->>N: names the stage where the work stands, and what's due in it (Stage) [P8.4]
  opt an older rn's work, read into its course, while the flow hasn't ended [P7.5]
    N->>S: gives the aim, with the stages' names in the language of the talk (Steering) [P2.5]
    S-->>N: names the stage where the work stands again, with the line in them (Stage) [P2.5]
  end
  opt an older rn's steering, which holds no purpose, while the flow hasn't ended [P7.5]
    N->>U: proposes the purpose and intent, from the work's outcome and decisions (Purpose) [P5.3]
    U->>N: agrees (Purpose) [P5.3]
    N->>S: gives the aim, with the purpose and intent, each decision weighed by them (Steering) [P5.4]
  end
  N->>D: reads the steering whole, its purpose, intent, and decisions among it (Steering) [P5.4]
  N->>RL: starts again each role that the stop left without its result (Round) [P7.3]
  N->>U: tells where the work stands, by steering's line as given (Stage) [S3]
```

#### S5: the work called off

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant RL as roles
  participant GH as GitHub
  U->>O: says to call the work off (Work) [S5]
  O->>RL: stops each role (Round) [S5]
  O->>U: asks what goes, such as the pull request, the branch, or the worktree (Work) [P11.3]
  U->>O: confirms what goes (Work) [P11.3]
  O->>GH: removes only what the user confirmed (Work) [P11.3]
```

#### S6: what rn makes for speed goes through the design and the refactoring

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant S as steering
  participant G as generator
  participant E as evaluator
  participant RF as refactorer
  alt the flow takes the design after a prototype [P10.4]
    S-->>O: names the design's task (Task) [P9.6]
    O->>O: reads the prototype's files on the work's branch (Deliverable) [P10.4]
    O->>S: gives the aim, the design's task naming the prototype's files to take in (Task) [P10.4]
    S-->>O: names the design's next role, with the task's words (Round) [P10.1]
    O->>G: makes the software design and the test design, taking in the files that the task names (Round) [P10.4]
    O->>E: tries the Round as its people would (Round) [P4.1]
    E-->>O: gives its answer on each condition (Result) [P4.2]
    opt the trial finds part of the prototype's code that the design doesn't lay out [P10.4]
      O->>S: gives the aim, the task made again within its limit (Steering) [P4.3]
    end
    S-->>O: names the task of development and tests, with the software design and the test design (Round) [P10.3]
    O->>G: brings the prototype's code to what the design lays out, with its tests (Round) [P10.4]
    O->>E: tries the Round as its people would (Round) [P4.1]
    E-->>O: gives its answer on each condition (Result) [P4.2]
  else the user's flow skips the design [P8.2]
    S-->>O: names the next stage of the flow (Stage) [P9.6]
  end
  S-->>O: names the refactoring, once the stage before it ends (Stage) [P10.5]
  O->>RF: refactors what was made for speed with the rest of its kind, clearing what adds nothing (Round) [P6.2]
  RF-->>O: gives its result (Result) [P6.3]
  O->>U: proposes the merge after the inspection, as S1 shows (Work) [S6]
```

Strategies:

- Where the flow takes the design after a prototype, the orchestrator reads the work's branch and
  names the prototype's files to take in, in the design task's own words, with no record added.
  [P10.4]\
  Intent: the prototype's code goes through the design, named where the generator reads its task.\
  Over: a record of the prototype's files that steering hands on, as it would give the task's words
  a second writer, while the orchestrator already writes each task's words.

#### S7: each result carries the work on, or the orchestrator knows why not

A role's end:

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant RL as roles
  participant H as role-ended hook
  participant S as steering
  U->>O: leaves the work to rn (Work) [S7]
  O->>RL: starts a role on its Round or Fix, or gives it the answer to its point (Round) [P2.6]
  RL->>H: ends, naming its result (Result) [P7.4]
  H->>S: hands on the result (Result) [P7.4]
  alt the task still stands at that Round or Fix, with no later role's result in it [S7]
    S-->>H: takes it, moving the task on (Task) [S7]
    RL-->>O: gives its result (Result) [P5.1]
  else the task has closed, has let go of that Round or Fix, or holds a later role's result in it [P7.6]
    S-->>H: says that it doesn't take the result, why, and which aim carries the work on (Result) [P7.6]
    H-->>RL: keeps it going until its last reply carries those words as given, with what it made, found, or asks where the task has closed (Result) [P7.6]
    RL->>H: ends, its last reply carrying them (Result) [P7.6]
    RL-->>O: gives its result, with those words (Result) [P7.6]
    opt what the role made, found, or asked still bears on the work [P5.1]
      O->>S: gives the aim that carries the work on from it (Steering) [P7.6]
    end
  end
```

An aim given while roles run:

```mermaid
sequenceDiagram
  participant O as orchestrator
  participant S as steering
  O->>S: gives the aim, with each task left (Steering) [P5.4]
  alt the aim completes a task in which no Round or Fix holds a role's result yet [P7.9]
    S-->>O: refuses the whole aim, naming the task and why (Task) [P7.9]
    O->>S: gives the aim again, mended (Steering) [P7.9]
  else each task that the aim completes has a Round or a Fix that holds a role's result [P7.9]
    S-->>O: names each task closed, as completed or canceled, and each Round or Fix under way let go of, then what's due (Task) [P7.8]
    opt the orchestrator didn't mean one of them [P7.8]
      O->>S: gives the aim that carries the work on from it (Steering) [P7.6]
    end
  end
```

Strategies:

- steering takes a role's result while the task still stands at the role's Round or Fix and no later
  role has given a result in it, whether the task waits on that role or on what the role's earlier
  result led to. A Round counts once against the limit on making again, however often its evaluator
  ends. [S7]\
  Intent: a role that goes on with the answer to its point, or after it already ended, carries the
  work on as at its first end.\
  Over: taking a result only while the task waits on its role, as a point has the task wait on the
  orchestrator, so what the role makes on the answer would never count. Over: taking every result,
  as one of a step that the work has moved past would move the task on from where it stands now.
- steering says of each result that it doesn't take which of three ways left it, and the aim that
  carries the work on from what the role left in the worktree: where the task has closed, a new task;
  where the task let go of the Round or Fix, or a later role's result is in it, the same task with
  the role to take next, or completed where what was made holds. [P7.6]\
  Intent: the orchestrator mends each case through steering, never by a record made up by hand.
- The role-ended hook keeps a role whose result steering doesn't take going until the role's last
  reply carries steering's words as given, and then lets it end. [P7.6]\
  Intent: the orchestrator learns of it as the role ends, in the reply that it reads anyway, and the
  role still ends.\
  Over: the hook telling the orchestrator itself, as Claude Code hands what a hook says at a
  subagent's end to that subagent alone, by its
  [hooks reference](https://code.claude.com/docs/en/hooks#subagentstop). Over: letting the role end
  wherever Claude Code marks it as already kept going, as a role kept going for a result out of its
  form carries the same mark, and would end with nothing said.
- Once a role's task has closed, the role-ended hook asks the role for no result file, but for a last
  reply that carries, with steering's words, what the role made, found, or asks. At the role's end,
  steering removes whatever the role wrote in the closed task's Round or Fix after the close.
  [P7.6]\
  Intent: the orchestrator has the whole result from the reply alone, and nothing of a closed task's
  Rounds stays among the work's records.
- An aim that names for a task the role that its Round or Fix under way waits on keeps that Round or
  Fix, as an aim that names no role does, and only another role lets go of it. A Round or Fix is
  under way until each role that it takes has given its result, and one whose role asked a point
  waits on that role still. [P7.7]\
  Intent: an aim that copies a task as it stands, or that carries the answer to a role's point,
  leaves the role's work to count.\
  Over: starting a new Round or Fix wherever an aim names a role, as the result of the role still
  running would then belong to none, and its work would be made again.
- steering names, in its answer to an aim, each task that the aim closed, as completed or canceled,
  and each Round or Fix under way that it let go of. [P7.8]\
  Intent: the orchestrator sees a wrong close or a dropped Round while it still holds what it meant.\
  Over: refusing an aim that lets go of a Round under way, as steering can't tell a running role from
  one that a stop ended, and the orchestrator may mean it.
- steering refuses an aim that completes a task in which no Round or Fix holds a role's result yet,
  and changes nothing by it. The orchestrator can still cancel such a task by leaving it out of the
  aim, or start its role again. [P7.9]\
  Intent: a task named by mistake stays to be made.\
  Over: closing it and saying so, as nothing shows that anything was made in it.

### Deployment

![rn's deployment](images/deployment.svg)

The user installs rn into Claude Code from the ccpm marketplace, and starts it by typing its start
command in Claude Code, in the worktree of the work's branch.

Strategies:

- The scripts run on Python 3.9 or later, with its standard library alone. [S1]\
  Intent: rn runs wherever Claude Code and git run, with nothing more to install.
- The work's records lie in the user's worktree, on the work's branch, and go to the remote with
  it. [P7.1]\
  Intent: the pull request and any conversation on any computer hold the whole work.\
  Over: the plugin's own data folder in Claude Code, as it stays on one computer and off the
  branch, so no conversation elsewhere could pick the work up.
- Each trial copy lies in the system's temporary folder, and goes once its Round ends. So does the
  folder of each run of a prompt, which goes once the evaluator has judged the run, while the run's
  transcript stays where Claude Code keeps it. [P11.2]\
  Intent: a trial copy leaves nothing behind in the user's repository, even when a stop cuts it short.

### Directory structure

```text
plugins/rn/                        what Claude Code installs for the user
├── .claude-plugin/plugin.json
├── skills/<command>/SKILL.md      up starts or picks up, dn stops, ty says enough, gm asks a change
├── agents/<role>.md
├── hooks/hooks.json               the role-ended hook and the permission hook
├── domain/
│   ├── <role>.md                  each role's part, the orchestrator's among them
│   ├── best-practices/<kind>/
│   ├── schemas/                   the form of each record and each result
│   ├── references/                how to use a best practice, and how to weigh a change
│   └── scripts/
│       ├── steering/
│       ├── repository/
│       ├── role/                  the role-ended hook's script
│       └── permission/            the permission hook's script
├── README.md
└── CHANGELOG.md
dev/rn/                            what only rn's developers need, never installed
├── product-vision.md
├── architecture.md
├── images/
└── tests/unit/
.rn/                               rn's records, in the user's repository
├── <yyyymmdd>-<slug>/             one work's records
│   ├── steering.json
│   ├── closed.json                what's over, which left steering.json
│   └── tasks/<id>/<nn>-<content|refactor|fix>/
└── best-practices/<kind>/         the repository's own best practice of a kind
```

Strategies:

- The repository's own best practices lie apart from each work's records, in
  `.rn/best-practices/<kind>/`. [P3.3]\
  Intent: the repository's later work finds them after the work that made them merges.

## Test strategy

| Check | Test target | Kind | When | Exit criteria or measure |
|---|---|---|---|---|
| Lint | Unit | Quality | During the work | 0 findings. |
| Static analysis | Unit | Quality | During the work | 0 findings. |
| Complexity analysis | Unit | Quality | During the work | Each limit at the default of the tool that checks it. |
| Unit testing | Unit | Quality | During the work | Every case passes. |
| Code coverage | Unit | Quality | During the work | 100% statement (C0) and branch (C1) coverage. |
| Data compatibility testing | Unit | Quality | During the work | rn reads, without loss, each kind of record that each earlier version of rn wrote. |
| Scenario testing | E2E | Quality | At stages | The user's E2E run reaches its result with no stop that a fault caused. |
| Installation testing | E2E | Quality | At stages | The documented commands install, update, and uninstall rn on a fresh system. |
| Conformance and compliance testing | E2E | Quality | During the work, as the host's validator checks rn's manifests in seconds, without running rn | The host's validator of plugins finds 0 faults. |
| Alpha and beta testing | E2E | Benchmark | Apart from the work, in rn's real works, as only a long work shows whether the steering stays few | Whether the steering's decisions stay few as the work goes on, judged by the user from their own use. No automated check counts them, as a count made the target keeps or drops a decision by the count. |
