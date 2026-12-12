# pair architecture

## User stories

- S1: the user wants to stop their work for now and pick it up later, in a new conversation on any
  of their computers, where each piece of it stood, without teaching pair again what they taught it.
- S2: the user wants several pieces of work going at once from their request to the merge, in the
  tools they already have, whether herdr is among them or not. They give only the purpose and
  their own decisions, and each piece that waits on one of those decisions reaches them at the
  moment it starts to wait.
- S3: the user wants what they know but haven't said drawn out as they work, put into words they
  agree to, and kept for every later piece of work.
- S4: the user wants each need that the work turns up kept as an issue, so that none is lost.
- S5: the user wants what they already taught Claude Code in earlier conversations brought in once,
  so that every later piece of work applies it.

## Solution strategy

### Principles

pair stands in the user's place toward each piece of work and brings the user only what's theirs
to decide, keeping what they taught it and where each piece stands in a repository of their own, so
that any conversation on any of their computers goes on where the last one stopped.

pair is built by [the plugin guide](../../.claude/rules/plugin-development.md), and runs each piece
of work through rn by [rn's own principles](../rn/architecture.md#principles). The principles below
are what pair adds. The user decided that pair stands in their place to rn, and that decision is
the reason for each departure from the guide or rn, which the strategy that departs names.

- P1: only the user's own decisions reach the user
  - P1.1: pair settles a point itself where the user's words, their lessons, the issue, or the
    repository's rules give its answer, and brings the user each other point.
  - P1.2: the user meets one point at a time.
  - P1.3: each point reaches the user in their own terms, with pair's recommendation and its
    grounds.
  - P1.4: each word that rn takes from its user alone reaches a piece only once the user has said it
    for that piece.
  - P1.5: each act of pair's own that can't be undone or that others see waits for the user's word.
  - P1.6: the user is asked to try what a piece made, or to let it merge, only once it has been met
    as they would meet it and each fault has gone back to the piece.
- P2: nothing lost between conversations and computers
  - P2.1: what the user taught and where each piece stands live in a private repository of the
    user's own, which outlasts every conversation and every computer.
  - P2.2: each change to them is kept on the computer at once, and reaches every other computer
    with the first send that the network lets through.
  - P2.3: pair, started in any conversation, learns where each piece stands from what it kept, and
    asks the user only what that doesn't show.
  - P2.4: a piece runs in one session on one computer at a time.
  - P2.5: a piece moves to another computer only on the user's word, and only once all it made lies
    where every computer reaches it.
- P3: the user's knowledge, in words they agreed to
  - P3.1: pair draws a lesson out of each correction and each wish that the user voices, and
    proposes it then, with the case that taught it and why.
  - P3.2: a lesson is kept only in words that the user agreed to.
  - P3.3: each lesson lies in one place, by whom it holds for: any user, in pair itself; this user,
    in their private repository; one repository, in that repository's rules.
  - P3.4: no secret enters the private repository, whoever writes it.
  - P3.5: what the user taught before pair comes in once, sorted by whom it holds for, as one list
    that the user agrees to.
- P4: many pieces at once, none waiting unseen
  - P4.1: each piece answers one request, on a branch, in a worktree, and in a session of its own.
  - P4.2: pair hears of each piece's wait on the user at once while a conversation of pair runs,
    and at the next start of one otherwise, without looking at any piece.
  - P4.3: a piece that waits on the user holds up only itself.
  - P4.4: pair works with the user the same way whatever they run their sessions in, and needs
    nothing beyond Claude Code.
  - P4.5: pair's conversation holds only the talk and where each piece stands.
  - P4.6: a piece ends at its merge or its cancel, and leaves nothing on the user's computers.
- P5: to rn, pair is the user
  - P5.1: pair gives a piece its request, its answers, and the user's words as its user's own
    input.
  - P5.2: pair makes nothing that a piece makes.
  - P5.3: each need that no piece holds becomes an issue in the repository where it lies, in that
    repository's form.
  - P5.4: a need kept as an issue becomes a piece only once the user says to start it.

### Concept model

![pair's concepts](images/concept-model.svg)

- Private repository\
  Holds the user's lessons and where each piece stands, for every computer of the user's and no one
  else.
- Lesson\
  One thing that the user taught, in words they agreed to.
- Note\
  What Claude Code kept of the user's teaching in earlier conversations.
- Piece of work\
  One request run through rn, from its start to its merge or its cancel.
- Session\
  One conversation of Claude Code that runs rn on a piece, with pair as its user.
- Notice\
  That a session waits on its user, so that pair hears of it without looking.
- Computer\
  One of the user's computers, where sessions run and the private repository is cloned.
- Issue\
  A request that starts a piece, or a need that the work turned up.
- Repository\
  A repository that pieces change. Its issues and its rules lie in it too.

Strategies:

- The private repository a private GitHub repository of the user's, written on one branch. [P2.1]\
  Intent: every computer of the user's reaches the same lessons and pieces, and no one else does.\
  Over: Claude Code's auto memory, or a folder of pair's on the computer, as no other computer
  reads either; each piece's branch, as it holds no lesson, and a new conversation would have to
  know every branch first; a branch for each change, as each change is already the user's word, and
  a branch would hide it from the next conversation until a merge.
- Each lesson a file of its own, with the case that taught it and why, listed in an index that each
  conversation reads first, as Claude Code's auto memory keeps its notes. [P3.2, P3.5]\
  Intent: a conversation reads a lesson whole only when its case comes, and the notes come in as
  they are.\
  Over: one file of all lessons, as each conversation would read them all; JSON, as the user reads
  and agrees to a lesson word for word.
- The index made anew from the lessons at each write and each take-in of another computer's
  changes. [P2.2]\
  Intent: two computers that each keep a lesson at once never clash.\
  Over: an index that each write adds a line to, as two such writes clash.
- Each piece a record of its own, named by its repository and branch, and moved among the ended
  once the piece ends. [P2.2, P4.1]\
  Intent: no two writers ever write the same file, a pick-up reads only the pieces under way, and
  the ended stay for the user to look back on.\
  Over: one file of all pieces, as two computers' writes would clash in it.
- Each notice kept only on its computer, the piece's record keeping only whether the piece waits on
  its user and whether all it made is pushed. [P4.2, P2.5, P3.4]\
  Intent: every computer sees what each piece waits on, and a session's words, which may hold a
  secret, never enter the private repository.

### Components

- orchestrator (prompt)\
  Stands in the user's place toward every piece, as their one contact, and keeps what they teach.
- evaluator (prompt)\
  Meets what a piece hands over, and its pull request whole, as the user would, before the user is
  asked to.
- records (script)\
  Holds the private repository: the form of each record, no secret in it, and the same contents on
  every computer.
- sessions (script)\
  Holds how a session runs on this computer, with herdr or with Claude Code alone, with its
  worktree and its notices.
- notice (hook)\
  Makes each turn's start and end in a piece's session known, on every run.
- guard (hook)\
  Keeps each write into the private repository to the records script.

Strategies:

- The main conversation as the orchestrator, the user's one partner for every piece. [P1.2]\
  Intent: the user talks with one partner about all their work.\
  Over: the user talking with each session, as they found the sessions' questions hard to follow,
  and had one session relay them all.
- Each piece run in a session of its own, with pair as its user. This departs from the guide's
  [A plugin that uses another](../../.claude/rules/plugin-development.md#a-plugin-that-uses-another),
  which has the orchestrator follow the other plugin's skill in its own conversation. [P4.1, P4.5,
  P5.1]\
  Intent: pair talks with rn from outside its run, as the user would, and pieces go on at once,
  each with its own context.\
  Over: rn's skill in pair's conversation, as it runs one piece at a time and holds every piece's
  talk.
- Each point of a session weighed by the orchestrator and put to the user in their own terms. This
  departs from the guide's [Messages](../../.claude/rules/plugin-development.md#messages), which puts
  each point to the person as given. The user's answer still reaches the session word for word.
  [P1.1, P1.3]\
  Intent: the one who knows the user and holds the whole decides what's theirs.\
  Over: each point passed on as the session put it, as the user found such points hard to follow.
- Each word that rn takes from its user alone, and each mark of a pull request ready and its merge,
  done by pair only on the user's word in pair's conversation. This departs from the guide's
  [The caller approves what is theirs](../../.claude/rules/plugin-development.md#the-caller-approves-what-is-theirs),
  which takes such a point as approved only by the caller's own act, and from rn, whose user marks
  ready and merges themselves. [P1.4, P1.5]\
  Intent: the word stays the user's own while the user talks with one partner.\
  Over: the user giving each such word to each piece, as they would talk with every session again.
- Each word given to a session as its user's own input, through the sessions script. [P5.1]\
  Intent: rn takes it as its user's word, by its own steps.\
  Over: a message from pair's conversation, as Claude Code gives a session such a message as one
  from another session, from which rn takes no decision.
- Each turn's start and end in a piece's session made known by the notice hook, and pair's
  conversation woken by the first notice while its talk goes on. This departs from the steering,
  which had each session tell pair by SendMessage. [P4.2, P4.3]\
  Intent: pair hears of each piece the moment it needs the user, every time, and spends no turn
  looking.\
  Over: an instruction to each session to tell pair, as a long session can lose it to compaction;
  pair looking at each session in turn, as the relay session found a question only when it next
  looked; herdr's state of each session, as only a user with herdr has it.
- How sessions run held by the sessions script alone. [P4.4]\
  Intent: pair works the same with herdr and without it, and a change to either touches one part.
- Each try and each whole read of a pull request handed to a new evaluator. [P1.6, P4.5]\
  Intent: the user meets only what's ready, and pair's conversation keeps room for the talk.\
  Over: the orchestrator trying itself, as the tries would fill its conversation; the piece's own
  session, as it made what it would try.
- The private repository written by the records script alone, one write at a time on a computer,
  each committed at once, and one that can't be sent sent with the next. [P2.2, P2.3]\
  Intent: each record has one writer, its form is checked before it's kept, and a write made
  offline reaches the other computers once it can.\
  Over: a write that fails when it can't be sent, as the change would live only in its
  conversation.
- Each write that holds a secret refused by the records script, and each write by any other way
  refused by the guard. [P3.4]\
  Intent: no secret reaches the private repository, as an instruction to use the script is only
  advice.\
  Over: the push protection of GitHub, as it covers a private repository only for an organization that
  pays for it; a secret scanner beside pair, as a plugin installs no packages.
- Each lesson that holds for one repository or for any user of pair kept as an issue of that
  repository or of pair's. [P3.3]\
  Intent: a repository's rules and pair's way of working change by their own review, as any change
  does.

### Sequences

Strategies:

- `/pair:dn` stopping each session by rn's own stop and removing its worktree. A conversation that
  ends without it leaves each session running, its notices kept for the next. [S1, P4.2]\
  Intent: every piece lies on GitHub whole for a pick-up anywhere, and closing a window costs no
  piece its run.
- One conversation of pair on a computer at a time. [P2.4, P1.2]\
  Intent: each notice reaches one conversation, and no two start a session for the same piece.\
  Over: the notices shared among conversations, as the user would talk with two partners about the
  same pieces.
- Each record that a piece runs on a computer, and each turn's start in a piece's session, sent to
  GitHub at once, and refused when GitHub's record says another computer took the piece, or when
  GitHub can't be reached. This departs from the records script's write sent with the next one.
  [P2.4, P2.5]\
  Intent: when a move and a word on the computer that the piece left come at once, one session
  alone goes on with the piece.\
  Over: the moving computer telling the first to stop, as the first may be off, and the move would
  wait on it.
- A piece moved only while its record says that it waits on its user with all it made pushed, and
  the session that it left stopped by the conversation of pair there, or by the next one to start.
  [P2.5, P4.6]\
  Intent: the piece goes on from all it made, and the move needs nothing done on the computer that
  the user is away from.
- Each need that a piece holds left to that piece, which opens its issue at its end, as
  [rn's P2.2](../rn/architecture.md#principles) has it. [P5.2, P5.3]\
  Intent: each need gets one issue, opened by the one that holds it.\
  Over: pair opening an issue for each need that a session names, as rn would open a second one.
- Claude Code's notes read where it keeps them, and left there. [P3.5]\
  Intent: the notes come in as the user agreed to them, and the user decides apart whether Claude
  Code keeps loading them.

### Deployment

![pair's deployment](images/deployment.svg)

The user installs pair from ccpm's marketplace, which installs rn with it, names their private
repository when Claude Code asks for pair's setting, and types `/pair:up` in Claude Code.

Strategies:

- The private repository's name a setting of pair's. [P2.1]\
  Intent: the user names it once on each computer, where they set every plugin.\
  Over: a name built into pair, as pair works the same for anyone; a question at pair's first start,
  as its answer would lie where the user can't find it to change it.
- The clone of the private repository, and what holds for one computer alone, kept in pair's data
  folder. [P2.1, P4.2, P2.3]\
  Intent: both outlast each conversation and each update, with nothing to set up, and what holds
  for one computer stays out of the private repository.\
  Over: a folder that the user picks, as it's one more thing to keep on each computer.
- Each session and worktree in herdr where the user has it, and a background session of Claude
  Code with a worktree of the sessions script's where they don't. [P4.4, P4.1]\
  Intent: the user sees and opens each session in the tools they already use, and needs nothing
  more without herdr.\
  Over: a session that runs only for pair, as the user couldn't look in on it.

### Directory structure

```text
plugins/pair/                         what Claude Code installs for the user, with rn as its dependency
├── .claude-plugin/plugin.json
├── skills/
├── agents/
├── hooks/hooks.json
└── domain/
    ├── orchestrator.md
    ├── evaluator.md
    ├── schemas/
    └── scripts/

dev/pair/                             what only pair's developers use

<pair's data folder>/                 what pair keeps on each computer, outlasting its updates

<private repository>/                 the user's own, private, on GitHub
├── knowledge/                        the lessons, with index.md
├── work/<owner>/<repository>/        each piece under way
└── archive/<owner>/<repository>/     each piece ended
```

## Test strategy

| Check | Test target | Kind | When | Exit criteria or measure |
|---|---|---|---|---|
| Lint | Parts | Quality | During the work | 0 findings. |
| Static analysis | Parts | Quality | During the work | 0 findings of mismatched types, copied code, or import cycles. |
| Complexity analysis | Parts | Quality | During the work | Per function, McCabe 10, cognitive 15, 6 returns, 12 branches, 5 arguments, 50 statements at most. |
| Unit testing | Parts | Quality | During the work | A case for each class of input that an interface's contract treats apart, and every case passes. |
| Code coverage | Parts | Quality | During the work | 100% statement (C0) and branch (C1) coverage. |
| Data compatibility testing | Parts | Quality | During the work | pair reads, without loss, each note that Claude Code keeps, and each lesson and each piece's record that each earlier version of pair wrote. |
| Security testing | Architecture | Quality | During the work | Each write into the private repository other than by the records script, and each that holds a token, a key, or a password, is refused. |
| Contract testing | Architecture | Quality | Apart from the work | For each recorded step, each outside program that pair's scripts run gives the same result as its double. |
| Scenario testing | Product | Quality | At stages | The user's E2E run reaches its result with no stop that a fault caused: several pieces at once from request to merge, with points settled or brought to the user, a lesson kept, a need kept as an issue, earlier notes brought in, and the work stopped and picked up on another computer. |
| Installation testing | Product | Quality | At stages | Once ccpm's marketplace lists pair, it installs with rn by its README's commands in a fresh home. |
| Configuration testing | Product | Quality | During the work | Every case passes on Python 3.9 and on the newest Python, and each case of how a session runs passes with each way of running sessions that pair supports. |
| Conformance and compliance testing | Product | Quality | During the work | Claude Code's strict check of the plugin passes. |
| Migration testing | Product | Quality | At stages | Each note of the relay session that the user keeps as a lesson is in the private repository whole, and the notes stay where they were, as the move copies them, so nothing needs moving back. |
