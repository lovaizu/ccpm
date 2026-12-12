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
are what pair adds. The user decided that pair stands in their place to rn, so pair passes on only
the user's own word, and that decision is the reason for each rule of the guide or of rn that pair
departs from. Each strategy that departs names the rule it departs from.

- P1: only the user's own decisions reach the user
  - P1.1: pair settles a point of a piece of work itself where the user's words, their lessons, the
    issue, or the repository's rules give its answer, and brings the user each point whose answer
    none of these gives.
  - P1.2: the user meets one point at a time.
  - P1.3: each point reaches the user in their own terms, with pair's recommendation and its
    grounds, which pair forms from the work and the rules, rather than as the piece put it.
  - P1.4: each word that rn takes from its user alone reaches a piece only once the user has said it
    for that piece.
  - P1.5: each act of pair's own that can't be undone or that others see waits for the user's word
    on it.
  - P1.6: the user is asked to try what a piece made, or to let it merge, only once it has been met
    as they would meet it and each fault that this showed has gone back to the piece.
- P2: nothing lost between conversations and computers
  - P2.1: what the user taught and where each piece of work stands live in a private repository of
    the user's own, which outlasts every conversation and every computer.
  - P2.2: each change to them is kept on the computer the moment it's made, and goes to every
    computer of the user's with the first send that the network lets through.
  - P2.3: pair, started in any conversation, learns where each piece stands from what it kept, and
    asks the user only what that doesn't show.
  - P2.4: a piece of work runs in one session on one computer at a time.
  - P2.5: a piece moves to another computer only on the user's word, and only once all it made lies
    where every computer reaches it.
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
  - P3.5: what the user taught before pair comes in once, sorted by whom it holds for, as one list
    that the user agrees to.
- P4: many pieces at once, none waiting unseen
  - P4.1: each piece of work answers one request, on a branch, in a worktree, and in a session of
    its own, so that pieces go on at once without touching each other.
  - P4.2: each time a piece starts to wait on the user, pair hears of it at once while a
    conversation of pair runs, and at the next start of one otherwise, without looking at any
    piece.
  - P4.3: a piece that waits on the user holds up only itself.
  - P4.4: pair works with the user the same way whatever the user runs their sessions in, and needs
    nothing beyond Claude Code.
  - P4.5: each try and each whole read of what a piece made goes to a helper that starts fresh, so
    that pair's conversation holds only the talk and where each piece stands.
  - P4.6: a piece of work ends at its merge or its cancel, and leaves nothing of it on the user's
    computers.
- P5: to rn, pair is the user
  - P5.1: pair gives a piece its request, its answers, and the user's words as its user's own
    input.
  - P5.2: pair makes nothing that a piece makes.
  - P5.3: each need that no piece of work holds becomes an issue of its own in the repository where
    it lies, in that repository's form.
  - P5.4: a need kept as an issue becomes a piece of its own only once the user says to start it.

### Concept model

![pair's concepts](images/concept-model.svg)

- Private repository\
  Holds what the user taught pair and where each piece of work stands, where every computer of the
  user's reaches it, and no one else.
- Lesson\
  One thing that the user taught, in words they agreed to, so that a later conversation applies it
  to a new case.
- Note\
  What Claude Code kept of the user's teaching in earlier conversations, which comes in once as
  lessons.
- Piece of work\
  One request run through rn, from its start to its merge or its cancel, so that any conversation
  knows where it stands.
- Session\
  One conversation of Claude Code that runs rn on a piece of work, and takes pair as its user.
- Notice\
  That a session waits on its user, with its last words, so that pair hears of it without looking.
- Computer\
  One of the user's computers, where sessions run and the private repository is cloned.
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
  [P3.2, P3.5]\
  Intent: a new conversation knows from the index which lessons there are, reads a lesson whole
  when its case comes, and the notes that the user already keeps come in as they are.\
  Over: one file of all lessons, as each conversation would read every lesson at its start, and
  the lessons grow with every piece of work; a record in JSON, as a lesson is prose that the user
  reads and agrees to word for word, and the few fields beside it are checked in the file itself.
- The index made anew from each lesson's own name and line on when it applies, at each write and
  each time the computer takes in another's changes. [P2.2]\
  Intent: two computers that keep a lesson each at once never clash, as neither writes a line that
  the other wrote.\
  Over: an index that each write adds its line to, as two computers that add a line at once clash
  on the same place in it.
- Each piece of work a record of its own, named by its repository and its branch, in a form that a
  script checks, and moved among the ended once the piece ends. [P2.2, P4.1]\
  Intent: two conversations or two computers that write different pieces never write the same file,
  and a pick-up reads only the pieces under way, while those ended stay for the user to look back
  on.\
  Over: one file of all pieces, as two writes from two computers would clash in it.
- Each notice kept on the computer where its session runs until pair has read it, the piece's
  record keeping only whether the piece waits on its user and whether all it made is pushed.
  [P4.2, P2.5, P3.4]\
  Intent: a notice outlasts a time when no conversation of pair runs, every computer sees what each
  piece waits on, and a session's words, which may hold anything, never enter the private
  repository.\
  Over: the whole notice in the piece's record, as a session's words may hold a secret.

### Components

![pair's components](images/components.svg)

- orchestrator (prompt)\
  Stands in the user's place toward every piece of work, as their one contact, so that they give
  only the purpose and their own decisions, and keeps what they teach.
- evaluator (prompt)\
  Meets what a piece of work hands over, and its pull request whole, as the user would, before the
  user is asked to.
- records (script)\
  Holds the private repository: the form of each lesson and each piece's record, nothing kept that
  holds a secret, and the same contents on every computer.
- sessions (script)\
  Holds how a session runs on this computer, with herdr where the user has it and with Claude Code
  alone where they don't: how it's started, given a word, and stopped, how its worktree is made
  and removed, each notice until pair reads it, and which conversation of pair runs here.
- notice (hook)\
  Makes each turn's start and end of a piece's session known, on every run, so that no piece waits
  unseen.
- guard (hook)\
  Keeps each write into the private repository to the records script, whoever makes it.

Strategies:

- Each command only an entry point, `/pair:up` to start or pick up and `/pair:dn` to stop, each
  pointing to the orchestrator's steps for each event. [S1]\
  Intent: every event reaches the one role that holds the talk and the work.
- The main conversation as the orchestrator, which talks with the user about every piece, and
  starts each session and each evaluator. [P1.2]\
  Intent: the user talks with one partner about all their work.\
  Over: the user talking with each session, as they found the sessions' questions hard to follow,
  and had one session relay them all.
- Each piece run in a session of its own, with pair as its user, apart from pair's conversation.
  This departs from the guide's
  [A plugin that uses another](../../.claude/rules/plugin-development.md#a-plugin-that-uses-another),
  which has the orchestrator follow the other plugin's skill in its own conversation. [P4.1, P4.5,
  P5.1]\
  Intent: pair talks with rn as the user would, from outside rn's run; pieces go on at once, each
  with its own context; and pair's conversation keeps room for the talk with the user.\
  Over: rn's skill followed in pair's conversation, as one conversation runs one piece at a time,
  and its context would hold the talk of every piece.
- Each point of a session weighed by the orchestrator against the user's purpose, their lessons,
  the issue, and the repository's rules, and put to the user in their own terms. This departs from
  the guide's [Messages](../../.claude/rules/plugin-development.md#messages), which has each point
  put to the person as given. The user's answer still reaches the session word for word. [P1.1,
  P1.3]\
  Intent: a session's point comes to pair as to its user, and the one who knows the user and holds
  the whole decides what's theirs, so that the user meets each point in words they follow, and the
  session gets only the user's own word.\
  Over: each point passed on as the session put it, as the user found such points hard to follow.
- Each word that rn takes from its user alone, such as that a try is enough or what to change,
  given to the piece only as the user said it in pair's conversation, as its user's own input, and
  each pull request marked ready and merged by pair only on the user's word to merge in that
  conversation. This departs from the guide's
  [The caller approves what is theirs](../../.claude/rules/plugin-development.md#the-caller-approves-what-is-theirs),
  which counts such a point approved only by the caller's own act, and from rn, whose user marks
  each pull request ready and merges it themselves. [P1.4, P1.5, P5.1]\
  Intent: the word stays the user's own, carried word for word, while the user talks with one
  partner.\
  Over: the user giving each such word to each piece themselves, or marking ready and merging each
  pull request themselves, as they would talk with every session again, which pair is there to end.
- Each request, each answer, and each word of the user's given to a session as its user's own
  input, through the sessions script. [P5.1]\
  Intent: rn takes each as its user's word, by its own steps, as it takes the user's.\
  Over: a message from pair's conversation, as Claude Code gives a session such a message as one
  from another session and never as its user's, so rn would take no decision from it.
- Each turn's start and end in a piece's session made known by the notice hook, which keeps the
  notice through the sessions script and has the piece's record say whether it waits on its user.
  [P4.2, P4.3]\
  Intent: pair hears of each piece the moment it needs the user, every time, however long the
  session runs, and whether or not a conversation of pair runs then.\
  Over: an instruction in each session's first input to tell pair, as a long session can lose it
  when its context is compacted, and the piece then waits unseen; pair looking at each session in
  turn, as the relay session found a session stopped on a question only when it next looked, and
  spent its turns looking; herdr's state of each session, as only a user with herdr has it, and
  it's still a look.
- pair's conversation waiting on the notices of this computer apart from its talk, and woken by
  the first that comes. [P4.2]\
  Intent: the talk with the user goes on while pair waits, and no turn is spent looking.
- How sessions run held by the sessions script alone, the rest of pair naming neither herdr nor
  Claude Code's way of running sessions. [P4.4]\
  Intent: pair works the same for a user with herdr and one without it, and a change to either
  touches one part.
- Each try of a hand-over and each whole read of a pull request handed to a new evaluator, with the
  piece's worktree and what the hand-over says to try. [P1.6, P4.5]\
  Intent: the user meets only what's ready, and pair's conversation holds the talk with every piece.\
  Over: the orchestrator trying each itself, as the tries of many pieces would fill the one
  conversation that holds the talk; the piece's own session, as it made what it would try.
- The private repository read and written by the records script alone, each write committed on the
  computer at once and sent to GitHub then, and a write that can't be sent sent with the next one.
  [P2.2, P2.3]\
  Intent: each record has one writer, its form is checked before it's kept, and a write made while
  the computer can't reach GitHub, or while another computer's write is still to be taken in, is
  kept and reaches the others once it can.\
  Over: a write that fails when it can't be sent, as the change would then live only in the
  conversation that made it.
- The writes into the private repository on one computer taken one at a time. [P2.2]\
  Intent: several sessions and pair's conversation on one computer never write over one another.
- Each write that holds a secret refused by the records script, with where the secret lies.
  [P3.4]\
  Intent: a secret never reaches a repository that outlives the computer and lies on GitHub, and
  the user rewords the lesson without it.\
  Over: the push protection of GitHub, as it covers a private repository only for an organization
  that pays for GitHub Secret Protection; a secret scanner installed beside pair, as a plugin
  installs no packages.
- Each write into the private repository other than by the records script refused by the guard,
  whoever makes it. [P3.4]\
  Intent: no write escapes the check for a secret, as an instruction to use the script is only
  advice.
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
  participant H as notice
  participant R as rn session
  U->>O: /pair:dn, or asks to stop for now [S1]
  loop each piece whose session runs on this computer [S1]
    O->>N: gives the session rn's stop as its user's input (Session) [P5.1]
    R-->>H: ends its turn, its work pushed [P4.2]
    H->>N: keeps the notice (Notice) [P4.2]
    N->>K: records whether the piece waits on its user, all it made pushed (Piece of work) [P2.2]
    N-->>O: the notice (Notice) [P4.2]
    O->>N: stops the session (Session) [S1]
    O->>N: removes its worktree (Session) [P4.6]
    alt the worktree holds what isn't pushed [P2.5]
      N-->>O: refuses, naming what isn't pushed [P2.5]
      O->>U: what isn't pushed, with a recommendation [P1.3]
    else all of it is pushed [P2.5]
      O->>K: records the piece as stopped (Piece of work) [P2.2]
    end
  end
  O->>U: where each piece stopped, and what waits on the user [P1.3]
  Note over U,R: Later, in a new conversation, on this computer or another
  U->>O: /pair:up [S1]
  O->>N: takes this computer for this conversation of pair (Computer) [P2.4]
  opt another conversation of pair runs on this computer [P2.4]
    N-->>O: refuses, naming it [P2.4]
    O->>U: to go on in that conversation, or to close it first [P1.3]
  end
  O->>K: brings the private repository on this computer up to date (Private repository) [P2.3]
  opt the repository that the setting names can't be reached [P2.1]
    K-->>O: refuses, saying what stops it [P2.1]
    O->>U: what to set or grant, with a recommendation [P1.3]
  end
  O->>K: reads the index of lessons (Lesson) [P2.3]
  O->>K: lists each piece under way (Piece of work) [P2.3]
  O->>N: lists the sessions on this computer (Session) [P2.3]
  loop each session here whose piece runs on another computer or has ended [P2.4]
    O->>N: stops the session (Session) [P2.4]
    O->>N: removes its worktree (Session) [P4.6]
  end
  loop each piece under way [P2.3]
    alt its session runs on this computer [P2.3]
      O->>N: reads the notices kept since the last conversation (Notice) [P4.2]
    else it stopped [P2.3]
      opt no folder of its repository known on this computer [P2.3]
        O->>U: where the repository lies here, or to clone it, with a recommendation [P1.3]
        U->>O: answers [S1]
        O->>N: keeps where the repository lies on this computer (Repository) [P2.3]
      end
      O->>K: records the piece as run on this computer, sent to GitHub at once (Piece of work) [P2.4]
      alt GitHub's record says another computer took it first [P2.4]
        K-->>O: refuses, naming that computer [P2.4]
        O->>U: that it goes on there [P1.3]
      else GitHub takes the record [P2.4]
        O->>N: makes its worktree here from its branch (Session) [P4.1]
        O->>N: starts a session there with rn's pick-up as its user's input (Session) [P5.1]
      end
    else its session runs on another computer [P2.4]
      alt its record says it waits on its user, all it made pushed [P2.5]
        O->>U: whether to move it here [P2.5]
        U->>O: answers [P2.5]
        opt move it here [P2.5]
          O->>K: records the piece as run on this computer, sent to GitHub at once (Piece of work) [P2.4]
          alt GitHub's record no longer says it waits on its user with all it made pushed [P2.4]
            K-->>O: refuses, as the piece went on there [P2.4]
            O->>U: that it goes on there [P1.3]
          else GitHub takes the record [P2.4]
            O->>N: makes its worktree here from its branch (Session) [P4.1]
            O->>N: starts a session there with rn's pick-up as its user's input (Session) [P5.1]
          end
        end
      else it still works there, or holds what isn't pushed [P2.5]
        O->>U: that it goes on there, and can move once it waits on them with all it made pushed [P1.3]
      end
    end
  end
  O->>N: waits on the notices of this computer (Notice) [P4.2]
  O->>U: where each piece stands, and what waits on the user [P1.3]
  Note over U,R: Meanwhile, on the computer that a piece left, where a conversation of pair may still run
  O->>N: gives the piece's session a word as its user's input (Session) [P5.1]
  R-->>H: starts its turn [P4.2]
  H->>N: has the start known (Session) [P4.2]
  N->>K: records that the piece works on this computer, sent to GitHub at once (Piece of work) [P2.4]
  alt GitHub's record says the piece runs on another computer [P2.4]
    K-->>N: refuses [P2.4]
    N-->>H: refuses [P2.4]
    H-->>R: refuses the turn [P2.4]
    N-->>O: the notice that the piece moved (Notice) [P2.4]
    O->>N: stops the session (Session) [P2.4]
    O->>N: removes its worktree (Session) [P4.6]
  else GitHub can't be reached [P2.4]
    K-->>N: refuses [P2.4]
    N-->>H: refuses [P2.4]
    H-->>R: refuses the turn [P2.4]
    N-->>O: the notice that GitHub can't be reached (Notice) [P2.4]
    O->>U: that the piece waits until GitHub can be reached [P1.3]
  end
```

Strategies:

- `/pair:dn` stopping each session by rn's own stop, removing its worktree, and recording each
  piece as stopped. [S1]\
  Intent: every piece lies on GitHub whole, so that a pick-up on any computer goes on from it, and
  no session runs while the user is away from all of pair.
- A conversation that ends without `/pair:dn` leaving each session running, its notices kept on
  the computer for the next conversation of pair. [P4.2]\
  Intent: closing a window costs no piece its run, and loses no notice.
- Each record that a piece runs on a computer, and each turn's start in a piece's session, sent to
  GitHub at once, and refused when the record that GitHub holds says that another computer took
  the piece, or, for a move, that the piece no longer waits on its user with all it made pushed. A
  turn's start that can't reach GitHub is refused too. This departs from the records script's
  strategy of a write that can't be sent sent with the next one. [P2.4, P2.5]\
  Intent: when a move and a word on the computer that the piece left come at once, GitHub takes
  whichever reaches it first and refuses the other. One session alone then works on the piece, even
  while a conversation of pair still runs on the computer that the piece left.\
  Over: the record kept on the computer and sent with the next write, as another computer would
  then move a piece whose session still works; the moving computer telling the first to stop the
  session, as the first may be off, and the move would wait on it.
- A session left on a computer after its piece moved stopped, and its worktree removed, by the
  conversation of pair there once its turn is refused, or by the next start of pair there where
  none runs. [P2.4, P4.6]\
  Intent: nothing of the piece stays on the computer it left, while the move needs nothing done on
  the computer that the user is away from.
- One conversation of pair on a computer at a time, `/pair:up` refused while another runs there,
  and a conversation that ended, by `/pair:dn` or by its window closed, holding the computer no
  longer. [P2.4, P1.2]\
  Intent: each notice of the computer reaches one conversation, so no two answer it, and none starts
  a second session for a piece that another already runs.\
  Over: the notices shared among the conversations, each taken by the first that reads it, as each
  conversation would still start sessions at its start, and the user would talk with two partners
  about the same pieces.
- A piece moved only while its record says that it waits on its user with all it made pushed.
  [P2.5]\
  Intent: the piece goes on from all it made, and its session on the other computer, which waits on
  a word that only pair gives, makes nothing more.

#### S2: several pieces of work at once, each from the request to its merge

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant E as evaluator
  participant K as records
  participant N as sessions
  participant H as notice
  participant R as rn session
  participant G as GitHub
  U->>O: a request, an issue or a few words, in a repository of theirs [S2]
  O->>K: reads each lesson that bears on it (Lesson) [P1.1]
  opt what the request, the lessons, and the repository's rules leave open [P1.1]
    O->>U: one question, with a recommendation [P1.2]
    U->>O: decides [S2]
  end
  O->>K: records the piece as run on this computer (Piece of work) [P2.2]
  O->>N: makes the piece's worktree on a branch of its own (Session) [P4.1]
  O->>N: starts a session there with rn's start, the request, and the user's decisions as its user's input (Session) [P5.1]
  loop until the piece ends [S2]
    R-->>H: ends its turn [P4.2]
    H->>N: keeps the notice, with the session's last words (Notice) [P4.2]
    N->>K: records that the piece waits on its user (Piece of work) [P2.2]
    N-->>O: the notices kept since its wait began (Notice) [P4.2]
    alt a point whose answer the user's words, lessons, issue, or rules give [P1.1]
      O->>N: gives the session the answer as its user's input (Session) [P5.1]
    else a point that none of these answers [P1.1]
      O->>U: the point in their terms, with its options and a recommendation [P1.3]
      U->>O: decides [S2]
      O->>N: gives the session the user's decision as its user's input (Session) [P5.1]
    else something to try, or a merge proposed [P1.6]
      O->>E: starts one with the piece's worktree and what the hand-over says to try (Piece of work) [P4.5]
      E-->>O: what the user would meet, each fault with how it showed [P1.6]
      alt a fault [P1.6]
        O->>N: gives the session the fault as a change to make (Session) [P1.6]
      else none [P1.6]
        O->>U: what to try and how, or the merge proposed [P1.6]
        U->>O: that it's enough, what to change, or to merge [S2]
        alt that it's enough, or what to change [P1.4]
          O->>N: gives the session the user's word as its user's input (Session) [P1.4]
        else to merge [P1.5]
          O->>G: marks the piece's pull request ready (Piece of work) [P1.5]
          O->>G: merges it (Piece of work) [P1.5]
          O->>N: stops the session (Session) [P4.6]
          O->>N: removes its worktree (Session) [P4.6]
          O->>K: moves the piece among the ended (Piece of work) [P4.6]
        end
      end
    else the piece goes on, with nothing for the user [P4.3]
      Note over O,R: the session goes on with its work
    end
    R-->>H: starts its next turn [P4.2]
    H->>N: has the start known (Session) [P4.2]
    N->>K: records that the piece works on this computer, refused as S1 shows if it moved (Piece of work) [P2.4]
    O->>N: waits on the notices of this computer (Notice) [P4.2]
  end
  opt the user calls the piece off, at any point [P1.4]
    U->>O: calls it off [S2]
    O->>N: gives the session the user's word to call it off as its user's input (Session) [P1.4]
    N-->>O: the notice, with what rn would remove for the user to confirm (Notice) [P4.2]
    O->>U: what goes, to confirm [P1.5]
    U->>O: confirms [P1.5]
    O->>N: gives the session the user's confirmation as its user's input (Session) [P1.4]
    N-->>O: the notice that it's called off (Notice) [P4.2]
    O->>N: stops the session (Session) [P4.6]
    O->>N: removes its worktree, where it's left (Session) [P4.6]
    O->>K: moves the piece among the ended (Piece of work) [P4.6]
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
      O->>K: keeps the lesson (Lesson) [P3.2]
      opt it holds a secret [P3.4]
        K-->>O: refuses, naming where the secret lies [P3.4]
        O->>U: the lesson without the secret, to agree to anew [P3.4]
      end
    else it holds for one repository, or for any user of pair [P3.3]
      O->>O: takes it as a need of that repository, or of pair's, as S4 keeps a need [P3.3]
    end
  end
  opt any agent writes into the private repository other than by the records script [P3.4]
    D-->>O: refuses the write [P3.4]
  end
  Note over U,K: Each later conversation reads the index first, and a lesson whole when its case comes [P3.2]
```

#### S4: each need that the work turns up, kept as an issue

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant N as sessions
  participant G as GitHub
  U->>O: names a need as they work [S4]
  Note over U,O: A lesson or a note taken as a need comes the same way [P3.3]
  alt a piece's session turned it up, or it lies within a piece's purpose [P5.2]
    O->>N: gives that session the user's words as its user's input (Session) [P5.1]
    Note over O,N: rn keeps the need on its list, and opens its issue at its end on the user's word [P5.2]
  else no piece holds it [P5.3]
    O->>G: looks in the need's repository for an open issue that asks the same (Issue) [P5.3]
    alt an open issue asks the same [P5.3]
      O->>U: the open issue that already holds the need [S4]
    else none does [P5.3]
      O->>U: the issue proposed, its repository, and its words in that repository's form [P1.5]
      U->>O: agrees, rewords it, or drops it [P1.5]
      opt agreed [P1.5]
        O->>G: opens it (Issue) [S4]
        opt the user says to start it [P5.4]
          O->>O: starts it as a piece of its own, as S2 does [P5.4]
        end
      end
    end
  end
```

Strategies:

- Each need that a piece holds left to that piece, which keeps it on its list and opens its issue
  at its end on the user's word, as [rn's P2.2](../rn/architecture.md#principles) has it, and pair
  opening an issue only for a need that no piece holds. [P5.2, P5.3]\
  Intent: each need gets one issue, opened by the one that holds it.\
  Over: pair opening an issue for each need that a session names, as rn would open a second issue
  for the same need at its end.

#### S5: what the user taught before, brought in once

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant K as records
  U->>O: asks to bring in what they taught in earlier conversations of a repository [S5]
  O->>O: reads each note that Claude Code kept for that repository on this computer (Note) [P3.5]
  O->>U: the notes sorted into those kept for the user as they stand, those taken as a need, and those left, with why for each [P3.5]
  U->>O: agrees, or moves a note to another of them [P3.5]
  loop each note kept for the user [P3.5]
    O->>K: keeps it as a lesson (Lesson) [P3.2]
    opt it holds a secret [P3.4]
      K-->>O: refuses, naming where the secret lies [P3.4]
      O->>U: the lesson without the secret, to agree to anew [P3.4]
    end
  end
  opt a note taken as a need [P3.3]
    O->>O: keeps it as S4 keeps a need [P5.3]
  end
```

Strategies:

- The notes read where Claude Code keeps them, and left there. [P3.5]\
  Intent: the notes come in as the user already agreed to them, and the user decides apart whether
  Claude Code keeps loading them.

### Deployment

![pair's deployment](images/deployment.svg)

The user installs pair from ccpm's marketplace, which installs rn with it, names their private
repository when Claude Code asks for pair's setting, and types `/pair:up` in Claude Code.

Strategies:

- The private repository's name a setting of pair's, which Claude Code asks for when the user
  turns pair on, keeps in the user's settings on each computer, and lets the user change. [P2.1]\
  Intent: the user names the repository once on each computer, and changes it in the place where
  they set every plugin.\
  Over: a name built into pair, as pair works the same for anyone; a question at pair's first start
  on each computer, as pair would keep the answer in a place of its own, which the user would have
  to find to change it.
- The private repository cloned into pair's data folder on each computer. [P2.1]\
  Intent: the clone outlasts each update of pair, and every part of pair finds it with nothing to
  set up.\
  Over: a folder that the user picks, as it's one more thing to keep on each computer, and one that
  no part of pair finds by itself.
- The notices, the sessions that run on the computer, the conversation of pair that runs there, and
  where each repository lies on it kept in pair's data folder. [P4.2, P2.3]\
  Intent: what holds for one computer alone outlasts each conversation and each update, and stays
  out of the private repository.
- Each piece's session in a pane of herdr where the user has it, and a background session of
  Claude Code where they don't. [P4.4]\
  Intent: the user sees each session in the tools they already use, and opens it to look in.\
  Over: a session that runs only for pair, as the user couldn't look in on it.
- Each word given to a session as its user's input: where the user has herdr, by herdr's prompt to
  its pane; where they don't, by stopping the background session, which waits on its user, and
  resuming it in the background with the word as its next turn. [P5.1, P4.4]\
  Intent: rn takes each word as its user's own, whichever runs its session.
- Each piece's worktree made and removed by herdr where the user has it, and by the sessions script
  where they don't. [P4.1, P4.4]\
  Intent: herdr shows each piece's worktree and session to a user who works in it, and a user
  without herdr needs nothing more.

### Directory structure

```text
plugins/pair/                         what Claude Code installs for the user, with rn as its dependency
├── .claude-plugin/plugin.json        the manifest, with rn as its dependency and the private repository's name as a setting
├── skills/                           /pair:up and /pair:dn, each pointing to the orchestrator
├── agents/                           the evaluator's start
├── hooks/hooks.json                  the notice hook and the guard
└── domain/
    ├── orchestrator.md               how pair works with the user: each event's steps, then those that every event shares
    ├── evaluator.md                  what the evaluator does
    ├── schemas/                      the form of a lesson's head, of a piece's record, and of a notice
    └── scripts/
        ├── records                   reads and writes the private repository, and keeps it in step on every computer
        ├── sessions                  starts, gives a word to, and stops a session, makes and removes its worktree, and keeps its notices
        ├── notice                    the decision on a turn's start and end, run by the notice hook
        └── guard                     the decision on a write into the private repository, run by the guard

dev/pair/                             what only pair's developers use
└── tests/unit/                       the unit tests of pair's code

<pair's data folder>/                 what pair keeps on each computer, outlasting its updates
├── private/                          the clone of the private repository
├── notices/                          each notice not yet read
└── computer.json                     the sessions on this computer, its conversation of pair, and where each repository lies on it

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
| Data compatibility testing | Parts | Quality | During the work | pair reads, without loss, each note that Claude Code keeps, and each lesson and each piece's record that each earlier version of pair wrote. |
| Security testing | Architecture | Quality | During the work | Each write into the private repository other than by the records script, and each that holds a token, a key, or a password, is refused. |
| Contract testing | Architecture | Quality | Apart from the work | For each recorded step, each outside program that pair's scripts run gives the same result as its double. |
| Scenario testing | Product | Quality | At stages | The user's E2E run reaches its result with no stop that a fault caused: several pieces at once from request to merge, with points settled or brought to the user, a lesson kept, a need kept as an issue, earlier notes brought in, and the work stopped and picked up on another computer. |
| Installation testing | Product | Quality | At stages | Once ccpm's marketplace lists pair, it installs with rn by its README's commands in a fresh home. |
| Configuration testing | Product | Quality | During the work | Every case passes on Python 3.9 and on the newest Python, and each case of how a session runs passes with each way of running sessions that pair supports. |
| Conformance and compliance testing | Product | Quality | During the work | Claude Code's strict check of the plugin passes. |
| Migration testing | Product | Quality | At stages | Each note of the relay session that the user keeps as a lesson is in the private repository whole, and the notes stay where they were, as the move copies them, so nothing needs moving back. |
