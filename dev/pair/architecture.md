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

## Solution strategy

### Principles

pair stands in the user's place toward each piece of work and brings the user only what's theirs
to decide, keeping what they taught it and where each piece stands in a repository of their own, so
that any conversation on any of their computers goes on where the last one stopped.

pair is built by [the plugin guide](../../.claude/rules/plugin-development.md), and runs each piece
of work through rn by [rn's own principles](../rn/architecture.md#principles). The principles below
are what pair adds.

- P1: only the user's own decisions reach the user
  - P1.1: pair answers each point of a piece of work that the user's purpose, their lessons, the
    issue, or the repository's rules already settle, as the user would.
  - P1.2: each point left to the user reaches them one at a time, in their own terms: what happens
    now, what changes, the options, and pair's recommendation with its grounds, which pair forms
    from the work and the rules, never passing the point on as it came.
  - P1.3: an act that can't be undone or that others see, such as a merge, an issue, a word that a
    try is enough, or a lesson kept, waits for the user's word.
  - P1.4: before the user is asked to try what a piece made or to let it merge, it has been tried
    and read whole as the user would, and each fault that this shows has gone back to the piece.
- P2: nothing lost between conversations and computers
  - P2.1: what the user taught and where each piece of work stands live in a private repository of
    the user's own, which outlasts every conversation and every computer.
  - P2.2: each change to them is kept where every computer of the user's reaches it, the moment
    it's made, so that a conversation that ends at any moment loses nothing.
  - P2.3: pair, started in any conversation, learns where each piece stands from what it kept and
    from the piece itself, and asks the user only what neither shows.
  - P2.4: a piece of work runs in one session on one computer at a time, and moves to another only
    on the user's word, once its session where it ran has stopped.
- P3: the user's knowledge, in words they agreed to
  - P3.1: pair draws out a lesson from each correction and each wish that the user voices as they
    work, and proposes it then, with the case that taught it and why.
  - P3.2: a lesson is kept only in words that the user agreed to, so that each later conversation
    applies it, to cases it never met, as the user meant it.
  - P3.3: each lesson lies in one place, by whom it holds for: how any user works with pair in
    pair itself, what holds for this user in their private repository, and what holds for one
    repository in that repository's rules.
  - P3.4: no secret, such as a token, a key, or a password, enters the private repository, whoever
    writes it.
- P4: many pieces at once, none waiting unseen
  - P4.1: each piece of work answers one request, on a branch, in a worktree, and in a session of
    its own, so that pieces go on at once without touching each other.
  - P4.2: a piece of work tells pair the moment it waits on the user, stops, or is ready to merge,
    and pair looks at no piece to find out.
  - P4.3: a piece that waits on the user holds up only itself.
  - P4.4: pair works with the user the same way whatever the user runs their sessions in, and needs
    nothing beyond Claude Code.
  - P4.5: pair's own conversation holds the talk with the user and where each piece stands, and
    hands each long try or long read to a helper that starts fresh.
  - P4.6: a piece of work ends at its merge or its cancel, and leaves nothing of it on the user's
    computer.
- P5: to rn, pair is the user
  - P5.1: pair gives a piece of work its request, its answers, and the user's word on each try and
    each stop as the user's own input, and makes nothing that the piece makes.
  - P5.2: work that a piece's purpose doesn't need, and each need that the work turns up, becomes an
    issue of its own in the repository where it lies, in that repository's form, and a piece of its
    own only once the user says to start it.

### Concept model

![pair's concepts](images/concept-model.svg)

- Private repository\
  Holds what the user taught pair and where each piece of work stands, where every computer of the
  user's reaches it, and no one else.
- Lesson\
  One thing that the user taught, in words they agreed to, with the case that taught it and why, so
  that a later conversation applies it to a new case.
- Piece of work\
  One request run through rn, from its start to its merge or its cancel: where it lies, which
  session runs it on which computer, what it waits on, and which other piece it waits for.
- Session\
  One conversation of Claude Code that runs rn on a piece of work, and takes pair as its user.
- Notice\
  What a session tells pair as it happens: that it waits on the user, that it stopped, or that its
  pull request is ready to merge.
- Issue\
  A request on GitHub that starts a piece of work, or a need that the work turned up, kept for the
  user to start.
- Repository\
  A GitHub repository that pieces of work change, with its issues and its rules, a lesson among
  them where it holds for that repository alone.

Strategies:

- The private repository a GitHub repository of the user's, private, written on one branch. [P2.1]\
  Intent: every computer of the user's reaches the same lessons and the same standing of each
  piece, and no one else reads them.\
  Over: Claude Code's auto memory, as it keeps its notes on one computer, under a folder named
  after that computer's path to the repository, which another computer or repository never reads;
  a folder of pair's own on the computer, for the same reason; the branch of each piece, where rn
  keeps the piece's own records, as a branch holds no lesson, and a new conversation would have to
  know every repository and branch before it found any; a branch for each change, as each change is
  already the user's agreed word, and a branch would keep it from the next conversation until a
  merge.
- Each lesson a file of its own, in the user's words, with the case that taught it and why, listed
  in an index that each conversation reads first, as Claude Code's auto memory keeps its notes.
  [P3.2]\
  Intent: a new conversation knows from the index which lessons there are, reads a lesson whole
  when its case comes, and the notes that the user already keeps move in as they are.\
  Over: one file of all lessons, as each conversation would read every lesson at its start, and
  the lessons grow with every piece of work; a record in JSON, as a lesson is prose that the user
  reads and agrees to word for word, and the few fields beside it are checked in the file itself.
- Each piece of work a record of its own, named by its repository and its branch, in a form that a
  script checks, and moved among the ended once the piece ends. [P2.2, P4.1]\
  Intent: two conversations or two computers that write different pieces never write the same file,
  and a pick-up reads only the pieces under way, while those ended stay for the user to look back
  on.\
  Over: one file of all pieces, as two writes from two computers would clash in it.

### Components

![pair's components](images/components.svg)

- orchestrator (prompt)\
  Stands in the user's place toward every piece of work, as their one contact, so that they give
  only the purpose and their own decisions, and keeps what they teach.
- evaluator (prompt)\
  Meets what a piece of work hands over, and its pull request whole, as the user would, before the
  user is asked to.
- records (script)\
  Holds the private repository: the form of each lesson and each piece's record, and their being
  the same on every computer.
- sessions (script)\
  Holds how a session runs: how it's started, told, read, and stopped, and how its worktree is made
  and removed, with herdr where the user has it and with Claude Code alone where they don't.
- guard (hook)\
  Keeps every secret out of the private repository, whoever writes it.

Strategies:

- Each command only an entry point, `/pair:up` to start or pick up and `/pair:dn` to stop, each
  pointing to the orchestrator's steps for each event. [S1]\
  Intent: every event reaches the one role that holds the talk and the work.
- The main conversation as the orchestrator, which talks with the user about every piece, and
  starts each session and each evaluator. [P1.2]\
  Intent: the user talks with one partner about all their work.\
  Over: the user talking with each session, as they found the sessions' questions hard to follow,
  and had one session relay them all.
- Each point of a session weighed by the orchestrator against the user's purpose, their lessons,
  the issue, and the repository's rules, before any of it reaches the user. [P1.1, P1.2]\
  Intent: the one who knows the user and holds the whole decides what's theirs, and puts it in their
  terms.
- Each request, each answer, and the user's word on each try and each stop given to a session as
  its user's own input, through the sessions script. [P5.1]\
  Intent: rn takes each as its user's word, by its own steps, as it takes the user's.\
  Over: a message from pair's conversation, as Claude Code gives a session such a message as one
  from another session, which makes nothing a turn of its user, so rn would take no decision from
  it.
- Each session told in its first input, and again at each pick-up, to tell pair's conversation by
  SendMessage when it waits on the user, stops, or is ready to merge. [P4.2]\
  Intent: pair hears of each piece at the moment it needs the user, and a new conversation of pair
  hears from each session that ran before it.\
  Over: pair looking at each session in turn, as the relay session found a session stopped on a
  question only when it next looked, and spent its turns looking; waiting on herdr's state of each
  session, as only a user with herdr has it, and it's still a look.
- How sessions run held by the sessions script alone, the rest of pair naming neither herdr nor
  Claude Code's way of running sessions. [P4.4]\
  Intent: pair works the same for a user with herdr and one without it, and a change to either
  touches one part.
- Each try of a hand-over and each whole read of a pull request handed to a new evaluator, with the
  piece's worktree and what the hand-over says to try. [P1.4, P4.5]\
  Intent: the user meets only what's ready, and pair's conversation holds the talk with every piece.\
  Over: the orchestrator trying each itself, as the tries of many pieces would fill the one
  conversation that holds the talk; the piece's own session, as it made what it would try.
- The private repository read and written by the records script alone, each write pushed as it's
  made, and brought up to date at each start. [P2.2, P2.3]\
  Intent: each record has one writer, its form is checked before it's kept, and no conversation
  ends with a change that only its computer holds.
- Each write into the private repository checked for a secret by the guard before it runs,
  whoever makes it. [P3.4]\
  Intent: a secret never reaches a repository that outlives the computer and lies on GitHub, as an
  instruction to look is only advice.\
  Over: the push protection of GitHub, as it covers a private repository only for an organization that
  pays for GitHub Secret Protection; a secret scanner installed beside pair, as a plugin installs no
  packages.
- Each lesson that holds for one repository or for any user of pair taken as a need of that
  repository or of pair's, and kept as an issue as S4 keeps a need. [P3.3]\
  Intent: a repository's rules and pair's way of working change by their own work and review, as
  any other change does.
- rn named as pair's dependency. [P5.1]\
  Intent: each session that pair starts can run rn.

### Sequences

#### S1: the work stopped, and picked up later anywhere

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant K as records
  participant N as sessions
  participant R as rn session
  U->>O: /pair:dn, or asks to stop for now [S1]
  loop each piece under way [S1]
    O->>N: stops its session by rn's own stop (Session) [P5.1]
    N->>R: types /rn:dn in as the user's input [P5.1]
    R-->>O: tells that it stopped, its work pushed (Notice) [P4.2]
    O->>K: records the piece as stopped (Piece of work) [P2.2]
  end
  O->>U: where each piece stopped, and what waits on the user [P1.2]
  Note over U,R: Later, in a new conversation, on this computer or another
  U->>O: /pair:up [S1]
  O->>K: brings the private repository to this computer, up to date (Private repository) [P2.3]
  opt no private repository on this computer yet [S1]
    O->>U: which repository of theirs holds it, or a new private one, with a recommendation [P1.2]
    U->>O: answers [S1]
    O->>K: clones it, or makes it on GitHub (Private repository) [P2.1]
  end
  O->>K: reads the index of lessons, and lists each piece under way (Lesson, Piece of work) [P2.3]
  loop each piece under way [P2.3]
    alt its session runs on this computer [P2.3]
      O->>N: reads where it stands, and tells it where to send its notices now (Session, Notice) [P4.2]
    else its session runs on another computer [P2.4]
      O->>U: whether to move it here, once its session there stops [P2.4]
      U->>O: answers [P2.4]
    else it stopped [P2.3]
      O->>N: makes its worktree here from its branch, and starts a session there (Session) [P4.4]
      N->>R: types /rn:up in as the user's input, with where to send its notices [P5.1]
      O->>K: records its worktree, its session, and this computer (Piece of work) [P2.2]
    end
  end
  O->>U: where each piece stands, and what waits on the user [P1.2]
```

Strategies:

- `/pair:dn` stopping each session by rn's own stop, and recording each piece as stopped. [S1]\
  Intent: every piece lies on GitHub whole, so that a pick-up on any computer goes on from it, and
  no session runs while no conversation of pair hears it.\
  Over: leaving each session running, as a notice sent while no conversation of pair runs is lost,
  and a pick-up on another computer would start a second session on the same branch.
- A conversation that ends without `/pair:dn` leaving each session running, for the next pick-up
  on that computer to tell each where to send its notices. [P2.3]\
  Intent: closing a window costs no piece its run.

#### S2: several pieces of work at once, each from the request to its merge

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant E as evaluator
  participant K as records
  participant N as sessions
  participant R as rn session
  participant G as GitHub
  U->>O: a request, an issue or a few words, in a repository of theirs [S2]
  O->>K: reads each lesson that bears on it (Lesson) [P1.1]
  opt what the request, the lessons, and the repository's rules leave open [P1.1]
    O->>U: one question at a time, with a recommendation [P1.2]
    U->>O: decides [S2]
  end
  O->>N: makes the piece's worktree on a branch of its own, and starts a session there (Session) [P4.1, P4.4]
  O->>K: records the piece, its worktree, its session, and this computer (Piece of work) [P2.2]
  O->>N: gives the session /rn:up with the request, the user's decisions, and where to send its notices (Session) [P5.1]
  N->>R: types it in as the user's input [P5.1]
  loop until the piece ends [S2]
    R-->>O: tells that it waits on the user, stopped, or is ready to merge (Notice) [P4.2]
    O->>N: reads what the session asks or hands over (Session) [P4.2]
    alt a point that the user's purpose, lessons, issue, or rules settle [P1.1]
      O->>N: answers it as the user would (Session) [P1.1]
      N->>R: types it in as the user's input [P5.1]
    else a point that's the user's [P1.2]
      O->>K: records what the piece waits on (Piece of work) [P2.2]
      O->>U: the point in their terms, with its options and a recommendation [P1.2]
      U->>O: decides [S2]
      O->>N: gives the session the user's decision (Session) [P5.1]
      N->>R: types it in as the user's input [P5.1]
      O->>K: records that the piece goes on (Piece of work) [P2.2]
    else something to try, or a pull request ready to merge [P1.4]
      O->>E: starts one with the piece's worktree and what the hand-over says to try (Piece of work) [P1.4, P4.5]
      E->>E: tries it, and reads the pull request whole, as the user would [P1.4]
      E-->>O: what the user would meet, each fault with how it showed [P1.4]
      alt a fault [P1.4]
        O->>N: gives the session the fault as a change to make (Session) [P1.4]
        N->>R: types it in as the user's input [P5.1]
      else none [P1.4]
        O->>U: what to try and how, or the merge proposed [P1.3]
        U->>O: enough, what to change, or merge [P1.3]
        opt merge [P1.3]
          O->>G: marks the pull request ready, and merges it [P1.3]
          O->>N: stops the session, and removes its worktree (Session) [P4.6]
          O->>K: moves the piece among the ended, and records that each piece that waited for it goes on (Piece of work) [P2.2]
        end
        opt enough, or what to change [P1.3]
          O->>N: gives the session the user's word (Session) [P5.1]
          N->>R: types it in as the user's input [P5.1]
        end
      end
    end
  end
  opt the user calls the piece off, at any point [P1.3]
    O->>U: what goes, such as the pull request, the branch, and the worktree, to confirm [P1.3]
    U->>O: confirms [P1.3]
    O->>N: gives the session the user's word to call it off, then stops it, and removes its worktree (Session) [P4.6]
    O->>K: moves the piece among the ended (Piece of work) [P2.2]
  end
  Note over U,G: A piece that waits on the user holds up only itself [P4.3]
```

#### S3: what the user knows, kept in their words

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant D as guard
  participant K as records
  U->>O: corrects pair, or says how they want a thing done, as they work [S3]
  O->>O: weighs whether it holds beyond this case, and whom it holds for [P3.1]
  O->>U: the lesson in words, with the case that taught it, why, and where it would be kept [P3.1]
  U->>O: agrees, rewords it, or declines [P3.2]
  opt agreed [P3.2]
    alt it holds for this user [P3.3]
      O->>K: keeps the lesson, and lists it in the index (Lesson) [P3.2]
      opt it holds a secret [P3.4]
        D->>K: stops the write before it runs, telling the orchestrator where the secret lies (Lesson) [P3.4]
        O->>U: the lesson without the secret, to agree to anew [P3.4]
      end
      K->>K: pushes it, so that every computer of the user's has it [P2.2]
    else it holds for one repository, or for any user of pair [P3.3]
      O->>O: takes it as a need of that repository, or of pair's, as S4 keeps a need [P3.3]
    end
  end
  Note over U,K: Each later conversation reads the index first, and a lesson whole when its case comes [P3.2]
```

#### S4: each need that the work turns up, kept as an issue

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant R as rn session
  participant G as GitHub
  R-->>O: a need beyond its piece's purpose, in what it tells or hands over (Notice) [S4]
  Note over U,O: A try, a lesson, or the user's words show such a need the same way
  O->>G: looks in the need's repository for an open issue that asks the same (Issue) [P5.2]
  alt an open issue asks the same [P5.2]
    O->>U: the open issue that already holds the need [S4]
  else none does [P5.2]
    O->>U: the issue proposed, its repository, and its words in that repository's form [P1.3]
    U->>O: agrees, rewords it, or drops it [P1.3]
    opt agreed [P1.3]
      O->>G: opens it (Issue) [S4]
      opt the user says to start it [P5.2]
        O->>O: starts it as a piece of its own, as S2 does [P5.2]
      end
    end
  end
```

### Deployment

![pair's deployment](images/deployment.svg)

The user installs pair from ccpm's marketplace, which installs rn with it, and types `/pair:up` in
Claude Code, which on each computer's first start asks for their private repository.

Strategies:

- The private repository cloned into pair's data folder on each computer. [P2.1]\
  Intent: the clone outlasts each update of pair, and the user names the repository once on each
  computer, with nothing else to set up.\
  Over: a folder that the user picks, as it's one more thing to keep on each computer, and one that
  no part of pair finds by itself.
- Each piece's worktree made by herdr where the user has it, and by git where they don't. [P4.4]\
  Intent: herdr shows each piece's worktree and session to a user who works in it, and a user
  without herdr needs nothing more.

### Directory structure

```text
plugins/pair/                         what Claude Code installs for the user, with rn as its dependency
├── skills/                           /pair:up and /pair:dn, each pointing to the orchestrator
├── agents/                           the evaluator's start
├── hooks/                            the hook that keeps a secret out of the private repository
└── domain/
    ├── orchestrator.md               how pair works with the user: each event's steps, then those that every event shares
    ├── evaluator.md                  what the evaluator does
    ├── schemas/                      the form of a lesson and of a piece's record
    └── scripts/
        ├── records                   reads and writes the private repository, and keeps it in step on every computer
        ├── sessions                  starts, tells, reads, and stops a session, and makes and removes its worktree
        └── guard                     the decision on a write into the private repository, run by the hook

dev/pair/                             what only pair's developers use
└── tests/unit/                       the unit tests of pair's code

<private repository>/                 the user's own, private, on GitHub, cloned into pair's data folder on each computer
├── knowledge/                        what the user taught pair
│   ├── index.md                      each lesson's name, and a line on when it applies
│   └── <lesson>.md                   one lesson
├── work/<owner>/<repository>/        each piece of work under way, a record named by its branch
└── archive/<owner>/<repository>/     each piece of work ended, a record named by its branch
```

## Test strategy

| Check | Test target | Kind | When | Exit criteria or measure |
|---|---|---|---|---|
| Lint | Parts | Quality | During the work | 0 findings. |
| Static analysis | Parts | Quality | During the work | 0 findings of mismatched types, copied code, or import cycles. |
| Complexity analysis | Parts | Quality | During the work | Per function, McCabe 10, cognitive 15, 6 returns, 12 branches, 5 arguments, 50 statements at most. |
| Unit testing | Parts | Quality | During the work | A case for each class of input that an interface's contract treats apart, and every case passes. |
| Code coverage | Parts | Quality | During the work | 100% statement (C0) and branch (C1) coverage. |
| Data compatibility testing | Parts | Quality | During the work | pair reads, without loss, each lesson and each piece's record that each earlier version of pair wrote. |
| Privacy testing | Architecture | Quality | During the work | Each write into the private repository that holds a token, a key, or a password is stopped. |
| Contract testing | Architecture | Quality | Apart from the work | For each recorded step, herdr, Claude Code, git, and GitHub give the same result as their doubles. |
| Scenario testing | Product | Quality | At stages | The user's E2E run, a new conversation on another computer picking the work up where it stopped, reaches its result with no stop that a fault caused. |
| Installation testing | Product | Quality | At stages | Once ccpm's marketplace lists pair, it installs with rn by its README's commands in a fresh home. |
| Configuration testing | Product | Quality | During the work | Every case passes on Python 3.9 and on the newest Python, and each case of how a session runs passes with herdr and with Claude Code alone. |
| Conformance and compliance testing | Product | Quality | During the work | Claude Code's strict check of the plugin passes. |
| Migration testing | Product | Quality | At stages | Each note of the relay session that the user keeps as a lesson is in the private repository whole, and the notes stay where they were, as the move copies them, so nothing needs moving back. |
