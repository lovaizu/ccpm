# dog architecture

## User stories

- S1: the user wants several pieces of their work going at once, from their request to the merge,
  each talked through with rn in a place of its own, in the tools they already have, whether herdr
  is among them or not.
- S2: the user wants each piece to go by what they value, what they check before each merge, and
  how they said their work goes, for every piece and for that piece, without saying any of it to a
  piece again.
- S3: the user wants to stop their work for now and pick it up later, on any of their computers,
  each piece in its own place where it stood.
- S4: the user wants a piece's pull request met as they would meet it, by what they check before
  each merge, when they ask for it while they talk with the piece, before they merge it.
- S5: the user wants each failure of CI on their pieces' pull requests mended up to its merge,
  without explaining to anyone how to look into it.
- S6: the user who worked with pair wants to go on with what they gave it, their private
  repository and each piece, without naming any of it again.

## Solution strategy

### Principles

dog readies and keeps a place of its own for each piece of the user's work, where the user talks
with rn themselves, and gives rn there all that the user said once for every piece and for that
piece, kept in a repository of the user's own, so that any conversation on any of their computers
picks each piece up where it stood.

dog follows [the plugin guide](../../.claude/rules/plugin-development.md), and runs each piece
of work through rn by [rn's own principles](../rn/architecture.md#principles). The principles below
are what dog adds. The user decided that they talk with each piece's rn themselves, in the piece's
own session. That decision is the reason for each departure from the guide, and each strategy that
departs says so.

- P1: the user's own talk with each piece
  - P1.1: the user talks with each piece's rn in the piece's own place, and dog answers no point of
    a piece in their stead.
  - P1.2: dog gives a piece's session words as its user only to start rn with what the user said
    once, and to stop it, and gives what the user said once again as the session's own context
    when Claude Code renews that context. All else that dog tells a session, it tells as another
    session.
  - P1.3: only the user marks a piece's pull request ready or merges it.
  - P1.4: dog does nothing that others see or that can't be undone until the user has said yes to
    it. They say yes to each such act on its own, but to the mends, which they said yes to once for
    all, and to removing what a piece left on the computer once the user merges its pull request, as
    the merge already holds all of the piece's work.
- P2: said once, held for every piece
  - P2.1: what the user values, what they check before each merge, and how their work goes, for
    every piece and for each piece, live in a private repository of the user's own, which outlasts
    every conversation and every computer.
  - P2.2: each piece's rn has all that the user said for every piece and for that piece from its
    start, and keeps it for as long as the piece runs.
  - P2.3: what the user said of one piece holds for that piece over what they said of every piece,
    where the two differ.
  - P2.4: dog keeps or changes what holds for every piece only once the user says that it holds for
    every piece, and never draws it from how one piece went. Each piece keeps only what holds for it
    alone.
  - P2.5: the values are the user's few, in words they agreed to. dog keeps no rule for each case
    among them or beside them, as such rules pile up into the trivial many that no one can use.
  - P2.6: a change to what the user said once reaches each piece the next time its rn starts or
    Claude Code renews its context, and the user says nothing of it to the piece.
  - P2.7: no secret enters the private repository, whoever writes it.
- P3: nothing lost between conversations and computers
  - P3.1: dog keeps each change to the private repository on the computer at once, and the change
    reaches every other computer with the first send that the network lets through.
  - P3.2: a piece runs on one computer at a time, and moves to another only once a stop has left
    all it made on GitHub.
  - P3.3: a start of dog on any computer brings back each piece's place where the piece stood, with
    rn going on in it, but for each piece that runs on another computer, and each whose pull
    request the user merged or closed meanwhile.
  - P3.4: dog asks the user again for nothing that they gave it or pair.
  - P3.5: a stop leaves each piece under way whole on GitHub with how far it got, and no worktree
    of the piece or of its mends on the computer.
- P4: a place of its own for each piece
  - P4.1: each piece answers one request, on a branch, in a worktree, and in a session of its own.
  - P4.2: dog works the same whatever the user runs their sessions in, and needs nothing beyond
    Claude Code and what rn needs.
  - P4.3: a piece ends at its merge or its cancel, and leaves nothing on the user's computers but
    what the user chose to keep of a piece they called off.
- P5: met as the user would, when the user asks
  - P5.1: when the user asks in a piece's own conversation for a review of its pull request before
    the merge, dog meets the pull request, and the review comes back to that conversation.
  - P5.2: one who didn't make the pull request meets it, by the user's values and arrangements and by
    each check that the user named. What the user said for that piece counts as much as what they
    said for every piece.
  - P5.3: dog hands on each review as it came, and weighs none of it.
- P6: each CI failure mended with no help from the user
  - P6.1: dog finds each new failure of CI on a piece's open pull request within minutes, and
    spends no model use while nothing fails.
  - P6.2: dog takes each failure's cause as a fact from CI's own records, and says that a cause the
    records don't show is unknown, never guessing it.
  - P6.3: dog leaves alone each failure that the pull request's plan expects.
  - P6.4: dog makes each mend apart from the work that fails, and the mend reaches that work only
    once dog has checked it.
  - P6.5: dog merges each mend that it has checked and asks the user nothing for it, as the user
    gave their word once for every mend.
  - P6.6: the piece's conversation hears of each mend that reached its branch, and of each failure
    that only the user can settle.
  - P6.7: a failure on the pull request of a piece that runs on no computer waits for the next
    start of dog that brings the piece back.

### Concept model

![dog's concepts](images/concept-model.svg)

- Private repository\
  Holds what the user said once and where each piece stands, for every computer of the user's and
  no one else.
- Value\
  One thing that the user values in their work, in their own words, by which rn judges each point
  of a piece and the evaluator each pull request.
- Evaluation\
  One thing that the user checks before each merge, as they settled it: for every piece, or for one
  piece alone, where it holds over one for every piece.
- Arrangement\
  One sentence on how a piece's work goes, as the user settled it: for every piece, or for one
  piece alone, where it holds over one for every piece.
- Piece of work\
  One request run through rn, from its start to its merge or its cancel, with how far it got.
- Issue\
  A request that starts a piece.
- Repository\
  A repository that pieces change, which holds their issues.
- Session\
  One conversation of Claude Code in a piece's own worktree on one computer, where the user talks
  with rn about the piece.
- Computer\
  One of the user's computers, where sessions run and dog keeps a clone of the private repository.
- Pull request\
  The change that a piece or a mend proposes to merge.
- Review\
  What one who didn't make a pull request met in it, as the user would before its merge: each fault
  that the user would meet, and each part of their use that no one met.
- CI failure\
  A check of CI that failed on a commit of a piece's open pull request, kept as one thing so that
  it's mended once.
- Mend\
  A change that undoes the CI failures of one piece's branch, made apart from the piece until the
  piece takes it in.

Strategies:

- The private repository is a private GitHub repository of the user's, written on one branch.
  [P2.1]\
  Intent: every computer of the user's reaches the same knowledge and pieces, and no one else does.\
  Over: Claude Code's auto memory, or a folder of dog's on the computer, as no other computer reads
  either; each piece's branch, as it holds no value, and a new conversation would have to know
  every branch first; a branch for each change, as each change is already the user's word, and a
  branch would hide it from the next conversation until a merge.
- The values, and the evaluations and arrangements for every piece, lie in one JSON file,
  `knowledge.json`, as the fields `values`, `evaluations`, and `arrangements`, checked by a schema,
  and each keep replaces the file whole. A `knowledge.json` that pair wrote holds no evaluations,
  and reads as one with none. [P2.1, P2.4, P2.5]\
  Intent: each start of rn and each review takes all that the user said for every piece from one
  read.\
  Over: a file for each lesson with an index, as the lessons piled up a rule for each case, nine on
  one user's first day, most restating one value; the evaluations in a file of their own, as dog
  reads and keeps them with the rest, and pair named `knowledge.json` to hold more than the values;
  Markdown, as only JSON lets a script check the form.
- A value says what rn judges a point by, an evaluation what the user checks before each merge, and
  an arrangement how a piece's work goes, such as how the user reviews what the piece made. An
  evaluation or an arrangement holds for every piece only once the user says that it does, and dog
  never draws one from a case. [P2.4, P2.5]\
  Intent: the user says once what holds for every piece, the values stay the few that rn judges
  each point by, and the user sees apart what the evaluator checks before a merge and how the work
  goes.\
  Over: an evaluation kept as an arrangement, as a review would then have to pick out of how the
  work goes what to check; dog lifting to every piece what it meets in several pieces, as the
  handling of a case would then become a rule for every case, which P2.5 keeps out.
- Where a piece's own evaluation or arrangement says otherwise than one for every piece, the
  piece's holds for it. [P2.3]\
  Intent: the user handles one piece apart and leaves every other piece unchanged.\
  Over: the one for every piece holding, as the user could except one piece only by changing every
  piece.
- Where the private repository holds no README.md, dog writes one that says what each file holds
  and why. [P2.1]\
  Intent: the user reads their records on GitHub, which opens the repository on its README.\
  Over: a README written over at each sync, as the sync would write over one that the user or pair
  wrote.
- Each piece has a record of its own, named by its repository and branch, and the record moves
  among the ended once the piece ends. [P3.1, P4.1]\
  Intent: no two writers ever write the same file, a start reads only the pieces under way, and the
  ended stay for the user to look back on.\
  Over: one file of all pieces, as two computers' writes would clash in it.
- A piece's record keeps the computer that runs it, the piece's own evaluations and arrangements,
  each one that no evaluation or arrangement for every piece already says, and its progress, a
  sentence or two on how far it got and what comes next. [P3.2, P3.3, P2.3]\
  Intent: every computer knows where each piece runs, and any start of dog brings each piece back
  as the last stop left it, with all the user said of it.\
  Over: keeping whether a piece waits on its user, as pair did, as dog hears no turn's end of a
  session, and a piece moves only once a stop leaves it on no computer.
- dog writes the evaluations and arrangements, for every piece and for each, and a piece's
  progress, in English, in its own words of fact, never in words that the user or a session said,
  and each write passes the same check for secrets as the values. [P2.7, P3.3]\
  Intent: the record holds only dog's account of what's settled and where the piece stood, and no
  secret reaches the private repository through it.\
  Over: the user's words kept as they said them, as the user turned that down for pair; a session's
  own words, as they may hold a secret.

### Components

![dog's components for each piece's place](images/components-places.svg)

![dog's components for reviews and mends](images/components-reviews.svg)

- orchestrator (prompt)\
  Readies and keeps each piece's place on this computer, keeps what the user says once, and brings
  each review and each mend to the piece it's for.
- evaluator (prompt)\
  Meets a piece's or a mend's pull request whole, as the user would before its merge.
- CI agent (prompt)\
  Mends a piece's CI failures from what CI's records show, apart from the work that fails.
- records (script)\
  Holds the private repository and what dog keeps of the user on this computer: the form of each
  record, no secret in it, the same contents on every computer, what each piece's rn is given, and
  what dog takes over from pair.
- sessions (script)\
  Holds how each piece's session and worktree, and each mend's worktree, run on this computer, with
  herdr or with Claude Code alone.
- knowledge (hook)\
  Hands the sessions script each compaction and each clear of a piece's session, so that rn there
  keeps all that the user said once.
- guard (hook)\
  Keeps each write into the private repository to the records script.
- watch (script)\
  Finds, with no model, each change of a piece's pull request that dog acts on: a new CI failure, a
  mend that CI passed, and a merge or a close, and each time that it can't reach GitHub.

Strategies:

- Each piece runs in a session of its own, where the user talks with rn, and dog's conversation
  isn't the user's partner for the pieces' points. This departs from the guide's
  [A plugin that uses another](../../.claude/rules/plugin-development.md#a-plugin-that-uses-another),
  which has the orchestrator follow the other plugin's skill in its own conversation. [P1.1, P4.1]\
  Intent: the user talks with rn in the way rn's makers built it for, and pieces go on at once, each
  with its own context.\
  Over: dog standing in the user's place toward each session, as pair did, as its judgment was
  shallow, its answers caused rework, and its talk was mostly noise; rn's skill in dog's
  conversation, as it runs one piece at a time.
- dog gives a session, as its user's own input and through the sessions script, only rn's start
  with its first word and rn's stop. [P1.2]\
  Intent: rn takes its start, and what the user said once, as its user's own, by its own steps.\
  Over: a message from dog's conversation, as Claude Code runs no command in a message from
  another session, and rn takes no decision from one.
- The first word is rn's start, with the request where the piece is new, and the text that the
  records script makes of the piece's knowledge. The text holds the values, then the evaluations and
  arrangements, both those for every piece and the piece's own, then how to ask dog's session for a
  review, and that where dog's session doesn't run, rn tells the user that `/dog:up` starts it.
  [P2.2, P2.3, P5.1]\
  Intent: rn settles each point from its start by all that the user said once, as rn takes from
  its first word what its user already settled.\
  Over: a file in the worktree for rn to read, as rn reads none, and a change to rn would be
  another plugin's.
- The knowledge hook has the sessions script give the same text into a piece's session again at
  each compaction and each clear of its context, and to no other session. [P2.2, P2.6]\
  Intent: rn keeps all that the user said once through a run that outlasts its context, and a
  change kept since its start reaches it then.\
  Over: dog starting the session anew at a large context, as pair did, as it took a notice of each
  turn's end; Claude Code's summary of the talk alone, as the summary keeps only what it judges
  worth keeping.
- The records script alone makes the text that a piece's rn is given. [P2.2]\
  Intent: rn's start and each renewal give the same words, and a change to the text touches one
  part.
- dog marks no piece's pull request ready and merges none. This departs from pair, which did both
  on the user's word in its conversation. [P1.3, P1.4]\
  Intent: the act that publishes the work stays the user's own, where they talk about the piece.\
  Over: dog acting on the user's word in its conversation, as a session once marked an article's
  pull request ready, which a merge would have published.
- A piece's session asks dog's session for a review by a message of Claude Code's between
  sessions, and dog sends the review back to the session that asked. [P5.1, P1.2]\
  Intent: the user asks where they talk about the piece, and the result comes back there.\
  Over: the user asking in dog's conversation, as they would leave the talk about the piece; the
  piece's session starting the evaluator itself, as rn's orchestrator starts only its own roles,
  and the evaluator needs what no piece holds, such as dog's view of every piece.
- dog keeps the name that other sessions reach its session by at each `/dog:up`, and the text of
  each piece holds it. Where a piece's session runs from an earlier conversation of dog, dog tells
  it the new name by a message. [P5.1, P2.2]\
  Intent: each piece's session reaches the conversation of dog that runs now.\
  Over: a name fixed in dog, as Claude Code names a session that the user didn't name itself, and
  only the user can rename a session.
- The evaluator and the CI agent run as subagents of dog's conversation, in the background, as the
  guide has roles run. This departs from pair, which ran them as background sessions of Claude
  Code's. [P5.1, P6.4]\
  Intent: a role's end wakes dog's conversation, which acts on it at once, as no talk of the
  user's runs there to be cut.\
  Over: background sessions of Claude Code's, as pair ran them only to keep each role's end out of
  the user's talk with pair.
- The orchestrator starts each evaluator and CI agent with the text of the piece that it's for.
  [P5.2, P2.3]\
  Intent: each role works in the user's name by all they said for every piece and for that piece.
- The orchestrator sends the piece's session each review as the evaluator wrote it, with nothing
  weighed or left out. [P5.3, P1.1]\
  Intent: rn weighs it with the user, who decides what's theirs.\
  Over: dog weighing each fault first, as pair did, as its judgment was shallow and made rework.
- The watch, a script that asks GitHub with no model, runs for as long as dog's conversation does,
  and each finding that it prints wakes the conversation as an event of Claude Code's. [P6.1,
  P4.3]\
  Intent: dog acts on each finding within minutes, and spends nothing while nothing changes.\
  Over: the notices that pair kept in its data folder for a wait in its conversation, as they served
  only to keep the user's talk with pair clear, which dog's conversation doesn't hold; a watch that
  ends at each finding, as what it met lies in it alone, and each start again would meet each
  standing failure anew.
- The watch looks at the pull requests of the pieces that run on this computer and of the mends
  into them. [P6.1, P6.7, P3.2]\
  Intent: dog mends each failure on the one computer whose session takes the mend in, and the user
  hears of it where they talk about the piece.\
  Over: every open pull request of the repositories, as pair did, as a pull request that no piece
  holds has no conversation where the user would hear of it.
- The watch looks at each watched pull request every five minutes or so, and widens the interval so
  that what's left of GitHub's rate limit lasts until it resets. [P6.1]\
  Intent: dog finds a failure within minutes, and the watch never takes from the user's other use
  of GitHub.\
  Over: a fixed interval, as every call made with the user's GitHub account, by rn's sessions too,
  shares the one limit.
- A failure is new when its check failed on a commit that the watch hasn't met failing. [P6.1]\
  Intent: a failure starts the CI agent once in a conversation, and fails anew only after a push.
- The orchestrator starts each CI agent for one failing branch, with its role in its agent's
  definition. [S5]\
  Intent: it runs without anyone explaining it each time, as the user asked.\
  Over: a prompt written for each failure, as the relay session did, as the user had to explain
  each.
- The CI agent takes each cause from CI's records of the failing run and from the failing branch,
  with the words that show it. [P6.2]\
  Intent: dog acts on the cause as checked, and a mend undoes what failed, not what might have.
- The CI agent reads what the failing pull request's plan expects from rn's records on its branch.
  [P6.3]\
  Intent: a failure that the work waits for, such as one that another pull request's merge clears,
  costs no mend.
- The CI agent makes each mend in a worktree of its own, with a branch cut from the failing branch
  and a pull request into it. This departs from rn's pull request into main. [P6.4, P6.5]\
  Intent: the mend reaches the work only by a merge that dog checked, and main's ruleset, which asks
  for an approving review, doesn't apply to it.\
  Over: the piece's own session, as the user had the mend made apart; a commit on the failing
  branch, as it would clash with the session's own; a pull request into main, as it would wait on
  the user's approving review, and reach the failing branch only after main.
- One mend at a time mends a failing branch. A new failure of a branch whose mend's pull request is
  open on GitHub, a failure of the mend's own pull request, and each fault that the evaluator finds
  in the mend each go to a new CI agent, which goes on with that mend's branch. [P6.4]\
  Intent: whatever comes before the merge goes on in the one mend, from any computer, and no mend
  is cut into another.\
  Over: a mend for each failure, as two mends of one branch would clash, and a mend of a mend would
  reach the failing branch only through two merges.
- A new evaluator reads each mend's pull request whole once the watch finds that CI passed on it,
  and the orchestrator merges it once the evaluator finds no fault, with no word asked of the user.
  [P6.4, P6.5]\
  Intent: dog asks the user nothing for a mend, and a mend reaches the work only once met by one
  who didn't make it.\
  Over: the CI agent merging its own, as it made what it would check.
- The orchestrator tells the piece's session by a message that a mend reached its branch, and of
  each failure whose cause CI's records don't show or whose mend stopped, with what the records do
  show. [P6.6, P6.2, P1.2]\
  Intent: the piece's next push carries the mend, and a failure that no fact explains reaches the
  user where they decide about the piece.
- The records script alone writes the private repository, one write at a time on a computer. It
  commits each write at once, and sends a write that can't be sent with the next one. [P3.1]\
  Intent: each record has one writer, its form is checked before it's kept, and a write made
  offline reaches the other computers once it can.\
  Over: a write that fails when it can't be sent, as the change would live only in its
  conversation.
- The records script refuses each write that holds a secret, and the guard refuses each write by
  any other way. [P2.7]\
  Intent: no secret reaches the private repository, as an instruction to use the script is only
  advice.\
  Over: the push protection of GitHub, as it covers a private repository only for an organization
  that pays for it; a secret scanner beside dog, as a plugin installs no packages.
- The sessions script alone holds how sessions and worktrees run. [P4.2]\
  Intent: dog works the same with herdr and without it, and a change to either touches one part.

### Sequences

#### S1: a piece from its request to its merge

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant R as records
  participant S as sessions
  participant P as piece's session
  participant W as watch
  U->>O: names a request to start (Issue) [S1]
  O->>S: checks that its session can start here (Session) [P4.1]
  alt the user's clone of the repository isn't where it was named [P4.1]
    S-->>O: refuses, naming the folder (Session) [P4.1]
    O->>U: asks where the clone lies (Repository) [P4.1]
  else Claude Code would ask a question as the session starts [P4.2]
    S-->>O: refuses, saying where to answer it once (Session) [P4.2]
    O->>U: asks them to answer it, then checks again (Session) [P4.2]
  else the session can start here [P4.1]
    O->>R: records that the piece runs here, sent at once (Piece of work) [P3.2]
    alt another computer runs the piece [P3.2]
      R-->>O: refuses, naming that computer (Piece of work) [P3.2]
      O->>U: says where the piece runs (Piece of work) [P3.2]
    else the piece runs here now [P3.2]
      O->>R: asks what the piece is given (Piece of work) [P2.2]
      R-->>O: gives the piece's text (Value, Evaluation, Arrangement) [P2.2]
      O->>S: starts its session, with rn's start, the request, and the text (Session) [P4.1]
      S->>P: gives rn's start, the request, and the text, as its user's (Value, Evaluation, Arrangement) [P1.2]
      S-->>O: gives where its worktree lies (Session) [P4.1]
      O->>W: watches its pull request too (Pull request) [P6.1]
      O->>U: says where to talk with the piece (Session) [S1]
    end
  end
  U->>P: talks with rn about the piece, up to the merge (Piece of work) [P1.1]
  alt the user merges the pull request [P1.3]
    U->>P: marks the pull request ready and merges it (Pull request) [P1.3]
    W->>O: finds the piece's pull request merged (Pull request) [P4.3]
    O->>S: stops its session, and removes its worktree and branch (Session) [P4.3]
    O->>R: moves the piece among the ended (Piece of work) [P4.3]
  else the pull request is closed without a merge [P1.4]
    W->>O: finds the piece's pull request closed (Pull request) [P1.4]
    opt its session, worktree, or branch remains [P1.4]
      O->>U: asks which of them goes, naming what isn't on GitHub (Piece of work) [P1.4]
      U->>O: confirms what goes (Piece of work) [P1.4]
      O->>S: removes only what the user confirmed (Session) [P1.4]
    end
    O->>R: moves the piece among the ended (Piece of work) [P4.3]
  end
```

Strategies:

- `/dog:up` and a request to start a piece run in dog's conversation, and the piece's place is
  ready once its session has rn's start. [S1, P1.1]\
  Intent: the user hears from dog only where to talk with each piece.
- A piece ends once the watch finds its pull request merged: its session stops, its worktree and
  branch go, and its record moves among the ended. [P4.3]\
  Intent: a piece leaves nothing on the user's computers, and no later start brings it back.
- Where the watch finds a piece's pull request closed without a merge, dog asks the user which of
  the piece's session, worktree, and branch that remain goes, as rn's call-off asks, and removes
  only what they confirm. The piece ends once the user has said what goes, and what they keep is
  theirs, which dog neither starts nor removes again. [P1.4, P4.3]\
  Intent: the user keeps what they chose to keep of a piece they called off, work that never
  reached GitHub stays theirs, and no later start brings the piece back.\
  Over: removing them as at a merge, as removing them can't be undone, and the user may have told
  rn to keep them.
- dog records that a piece runs here only once the checks that its session can start here have
  passed. [P3.2, P4.1]\
  Intent: no record says that a piece runs on a computer where no session runs it, which would keep
  every other computer from it.\
  Over: recording first and checking after, as a refused start would leave the piece held here
  until this computer starts dog again.
- The orchestrator hands the running watch the pull request of each piece that starts here, and
  the watch goes on without starting again. [P6.1]\
  Intent: the watch meets the new piece's pull request from its first push, and no failure that it
  already met starts a second CI agent.

#### S2: what the user says once

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant R as records
  participant G as guard
  participant P as piece's session
  participant K as knowledge
  participant S as sessions
  U->>O: says what they value, or that an evaluation or an arrangement holds for every piece or for one piece (Value, Evaluation, Arrangement) [S2]
  O->>U: puts the whole list as it'd be kept (Value, Evaluation, Arrangement) [P2.4]
  alt the user changes it [P2.4]
    U->>O: says what to change (Value, Evaluation, Arrangement) [P2.4]
  else the user agrees [P2.4]
    U->>O: agrees (Value, Evaluation, Arrangement) [P2.4]
    alt a value, or for every piece [P2.4]
      O->>R: keeps the knowledge anew (Value, Evaluation, Arrangement) [P2.1]
      O->>R: drops each it says from each piece that runs here or on no computer (Piece of work) [P2.4]
    else for one piece [P2.3]
      O->>R: keeps the piece's own anew (Evaluation, Arrangement) [P2.3]
    end
    alt the write holds a secret [P2.7]
      R-->>O: refuses, naming the line (Value, Evaluation, Arrangement) [P2.7]
    else GitHub can't be reached [P3.1]
      R-->>O: keeps it here, for the next write to send (Private repository) [P3.1]
    end
  end
  opt a write into the private repository by any other way [P2.7]
    O->>G: asks before a write by any other way (Private repository) [P2.7]
    G-->>O: refuses it, naming the records script (Private repository) [P2.7]
  end
  P->>K: compacts or clears its context (Session) [P2.6]
  K->>S: hands on the renewal (Session) [P2.2]
  S->>R: asks what the piece is given (Piece of work) [P2.2]
  R-->>S: gives the piece's text (Value, Evaluation, Arrangement) [P2.2]
  S-->>K: gives the text (Value, Evaluation, Arrangement) [P2.2]
  K-->>P: gives the text again (Value, Evaluation, Arrangement) [P2.2]
```

Strategies:

- dog keeps the values anew once the user says what they value, or that a value changed or no
  longer holds, and keeps what holds for every piece anew once the user says that an evaluation or
  an arrangement holds for every piece, or that one of them changed or no longer holds, a correction
  of one piece among them only where the user says so. It puts the whole list to the user as it
  would keep it, the values or what holds for every piece, and keeps it once they agree.
  [P2.4, P2.5]\
  Intent: the user says once what holds for every piece, in words they read, and how one piece
  went never becomes how every piece goes.\
  Over: a list kept without the user reading it, as every piece would then go in the user's name by
  words they never saw.
- Once dog keeps what holds for every piece, it takes the same out of the own of each piece that
  runs on this computer or on no computer, as this computer may write their records. A piece that
  runs on another computer drops it at that computer's next keep of its own. [P2.4, P3.2]\
  Intent: each piece holds only what holds for it alone, while each record keeps the one writer of
  the computer that runs its piece.\
  Over: each piece keeping it too, as a later change for every piece would meet the old words in
  each piece, where they would hold over it.
- The user tells dog's conversation what holds once, a value as well as an evaluation or an
  arrangement. A change reaches each piece's rn at its next start or its next renewal, in the text
  that the records script makes, and dog tells no session of it. [P2.6, P1.2]\
  Intent: the user keeps the words in one place, and each session goes on undisturbed.\
  Over: dog telling each running session by a message, as rn takes no decision from another
  session.
- dog asks the user for their values where the private repository holds none, and draws none from
  elsewhere. [P2.5]\
  Intent: rn judges each point in the user's name only by what they said.\
  Over: bringing in Claude Code's notes, as each note holds a case, and the notes piled up into the
  trivial many.

#### S3: the work stopped, and picked up on any computer

The stop:

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant S as sessions
  participant P as piece's session
  participant R as records
  participant W as watch
  participant GH as GitHub
  U->>O: stops dog for now (Piece of work) [S3]
  loop each piece that runs here [P3.5]
    O->>S: stops its session (Session) [P3.5]
    S->>P: gives rn's stop, as its user's (Session) [P1.2]
    P->>GH: pushes all it made, rn's records with where the piece stands among it (Piece of work) [P3.5]
    S->>GH: waits, up to a limit, for a push since the stop that holds all the worktree holds (Piece of work) [P3.5]
    alt the limit passes, or something it made isn't on GitHub [P3.5]
      S-->>O: refuses, naming what isn't (Session) [P3.5]
      O->>U: says what keeps the piece here (Piece of work) [P3.5]
    else all it made is on GitHub [P3.5]
      S-->>O: ends the session and removes the worktree (Session) [P3.5]
      O->>GH: reads where the piece stands in rn's records on its branch (Piece of work) [P3.3]
      O->>R: keeps how far the piece got (Piece of work) [P3.3]
      O->>R: records that it runs on no computer, sent at once (Piece of work) [P3.2]
    end
  end
  O->>S: removes each mend's worktree (Mend) [P3.5]
  O->>W: stops the watch (Pull request) [P3.5]
  O->>U: says where each piece stood (Piece of work) [S3]
```

The pick-up:

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant R as records
  participant S as sessions
  participant P as piece's session
  participant W as watch
  participant GH as GitHub
  U->>O: starts dog, on any computer (Private repository) [S3]
  O->>R: syncs the private repository (Private repository) [P3.1]
  R-->>O: gives the values, and the evaluations and arrangements for every piece (Value, Evaluation, Arrangement) [P2.2]
  opt no values are kept [P2.5]
    O->>U: asks what few things they value (Value) [P2.5]
    U->>O: gives them, in their words (Value) [P2.5]
    O->>R: keeps them (Value) [P2.5]
  end
  O->>R: keeps the name that other sessions reach dog's session by (Session) [P5.1]
  O->>R: lists the pieces under way (Piece of work) [P3.3]
  O->>GH: reads whether each one's pull request was merged or closed (Pull request) [P3.3]
  loop each piece under way [P3.3]
    alt it runs on another computer [P3.2]
      O->>U: says where it runs (Piece of work) [P3.2]
    else its pull request was merged or closed while dog didn't run [P3.3]
      O->>S: ends the piece as S1 does at its merge or its close (Session) [P4.3]
    else it runs here, with its session [P3.3]
      O->>P: tells, as another session, where dog's session now is, and to ask again for each review that didn't come back (Session) [P5.1]
    else it runs here without its session, or on no computer [P3.3]
      O->>S: checks that its session can start here, as in S1 (Session) [P4.1]
      alt the session can't start here [P4.1]
        O->>U: asks what S1 asks, and leaves the piece where it runs (Session) [P4.1]
      else the session can start here [P4.1]
        O->>R: records that it runs here, sent at once (Piece of work) [P3.2]
        O->>R: asks what the piece is given (Piece of work) [P2.2]
        O->>S: starts its session in its worktree, from all it pushed, with rn's start and the text (Session) [P3.3]
        S->>P: gives rn's start and the text, as its user's (Value, Evaluation, Arrangement) [P1.2]
      end
    end
  end
  O->>W: watches the pull requests of the pieces here (Pull request) [P6.1]
  O->>U: says where each piece stands, and where to talk with each (Session) [S3]
```

Strategies:

- `/dog:dn` stops each session by rn's own stop, waits until a push since the stop holds all that
  the session's worktree holds, ends the session, and removes each worktree that dog made here, the
  mends' included. [S3, P3.5]\
  Intent: every piece lies on GitHub whole for a pick-up anywhere, and dog knows that rn's stop has
  ended from what reached GitHub.\
  Over: a notice of each turn's end, as pair took, as the user had the notices go; waiting for the
  session to say that it stopped, as no part of dog hears a session's words.
- A conversation of dog's that ends without `/dog:dn` leaves each session running on this
  computer, and the watch and the roles end with it. Until `/dog:up` starts dog again, the user
  meets each CI failure only on GitHub, and a review that a piece's session asks for reaches no one,
  so rn there tells the user that dog's session doesn't run and that `/dog:up` starts it, as the
  piece's text says. The next `/dog:up` tells each running session where dog's session now is, and
  to ask again for each review that didn't come back, and its watch meets each standing failure
  anew. [S3, P5.1, P6.1]\
  Intent: closing a window costs no piece its run, and no review or failure goes unanswered without
  the user hearing why.\
  Over: dog keeping each review asked until it's answered, as rn in the piece's session already
  holds what it asked.
- `/dog:up` brings back, with no word asked, each piece that runs on no computer and each that runs
  here without its session, and leaves each that runs on another computer there. A piece whose pull
  request the user merged or closed while dog didn't run ends as S1 says, and doesn't start. [P3.3,
  P3.2, P4.3]\
  Intent: the user picks the work up by one command, on the computer where they're working, and no
  piece that ended meanwhile starts again, on a branch that GitHub may no longer hold.\
  Over: asking which pieces to start, as pair did, as the user decided that a start brings back
  each piece.
- The records script sends to GitHub at once each record that a piece runs on a computer or on
  none, and refuses the write when GitHub's record says that another computer runs the piece, or
  when GitHub can't be reached. This departs from the records script's rule that a write that can't
  be sent goes with the next one. [P3.2]\
  Intent: when two computers start the same piece at once, one session alone goes on with it.\
  Over: the computer that starts the piece telling the other to stop, as the other may be off.
- A piece moves to another computer only once `/dog:dn` has left it on no computer. [P3.2]\
  Intent: the piece goes on from all it made, and one session alone makes it.\
  Over: moving a piece that waits on its user with all it made pushed, as pair did, as dog hears no
  turn's end that says that the piece waits.
- At a stop's end, dog keeps the piece's progress in its own words of fact, from where rn's records
  on the piece's branch say it stands. [P3.3]\
  Intent: each later start tells the user where each piece stood, on any computer, from the
  records that rn keeps of the piece.\
  Over: progress kept at each turn's end, as pair did, as it took a notice of each turn.

#### S4: a pull request met before its merge

```mermaid
sequenceDiagram
  actor U as user
  participant P as piece's session
  participant O as orchestrator
  participant R as records
  participant E as evaluator
  U->>P: asks for the pull request to be met before the merge (Pull request) [S4]
  alt dog's session doesn't run [P5.1]
    P->>U: says that dog's session doesn't run, and that /dog:up starts it, as the piece's text says (Piece of work) [P5.1]
  else dog's session runs [P5.1]
    P->>O: asks dog's session for a review, as another session (Piece of work) [P5.1]
    alt the piece doesn't run here [P5.1]
      O-->>P: says that no piece of that name runs here (Piece of work) [P5.1]
    else the piece runs here [P5.1]
      O->>R: asks what the piece is given (Piece of work) [P5.2]
      R-->>O: gives the piece's text (Value, Evaluation, Arrangement) [P5.2]
      O->>E: meets the pull request whole (Pull request, Value, Evaluation, Arrangement) [P5.2]
      E-->>O: gives what it met (Review) [P5.2]
      O-->>P: hands it on as it came (Review) [P5.3]
      P->>U: weighs it with the user, as rn weighs each fact (Review) [P1.1]
    end
  end
  U->>P: merges the pull request, once they decide to (Pull request) [P1.3]
```

Strategies:

- The evaluator meets the pull request whole, its description, each change, and its checks on
  GitHub, and reads what the user settled for it in rn's records in the piece's worktree, writing
  nothing there. [P5.2, P4.1]\
  Intent: the user's merge puts all of it on the default branch, and the worktree stays the
  session's.

#### S5: a CI failure mended

```mermaid
sequenceDiagram
  participant W as watch
  participant O as orchestrator
  participant R as records
  participant C as CI agent
  participant S as sessions
  participant E as evaluator
  participant P as piece's session
  participant GH as GitHub
  actor U as user
  opt the watch can't reach GitHub [P6.1]
    W->>O: finds that GitHub can't be reached (Pull request) [P6.1]
    O->>U: says that no CI failure is found until GitHub is reached again (CI failure) [P6.1]
  end
  W->>O: finds a new failure of a piece's pull request (CI failure) [P6.1]
  O->>R: asks what the piece is given (Piece of work) [P6.4]
  O->>C: mends the failing branch (CI failure, Value, Evaluation, Arrangement) [S5]
  C->>S: makes the mend's worktree, from the open mend where there is one (Mend) [P6.4]
  alt the plan expects the failure [P6.3]
    C-->>O: names the words of rn's records that expect it (CI failure) [P6.3]
  else CI's records don't show the cause, or the mend stopped [P6.2]
    C-->>O: gives what the records show and don't, or what stopped it (CI failure) [P6.2]
    O->>P: tells, as another session, of a failure only the user can settle (CI failure) [P6.6]
  else the cause is known [P6.2]
    C-->>O: gives the mend, its pull request into the piece's branch (Mend) [P6.4]
    alt CI fails on the mend [P6.4]
      W->>O: finds a new failure of the mend's pull request (CI failure) [P6.4]
      O->>C: mends it in the same mend (CI failure) [P6.4]
    else CI passes on the mend [P6.4]
      W->>O: finds that CI passed on the mend (Mend) [P6.4]
      O->>E: meets the mend's pull request whole (Pull request, Value, Evaluation, Arrangement) [P6.4]
      E-->>O: gives what it met (Review) [P6.4]
      alt the evaluator finds a fault [P6.4]
        O->>C: mends each fault in the same mend (Review) [P6.4]
      else the evaluator finds none [P6.5]
        O->>GH: merges the mend into the piece's branch (Mend) [P6.5]
        O->>S: removes the mend's worktree and branch (Mend) [P4.3]
        O->>P: tells, as another session, that the mend reached its branch (Mend) [P6.6]
      end
    end
  end
```

Strategies:

- Where the watch can't reach GitHub, dog's conversation says to the user once that it finds no CI
  failure meanwhile, and the watch goes on asking, and says once when it reaches GitHub again.
  [P6.1]\
  Intent: the user knows that a failure may wait unmended, and hears of it once, not at each look.
- A failure of a piece that runs on no computer meets the first look of the watch of the start that
  brings the piece back. [P6.7, P3.2]\
  Intent: the mend lies on the computer whose session takes it in, and no mend moves a piece.\
  Over: a stopped piece's failure mended on any computer, as no session would take the mend in.

#### S6: what pair kept, taken over

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant R as records
  participant D as pair's data folder
  U->>O: starts dog, for the first time on this computer [S6]
  O->>R: asks the private repository's name (Private repository) [P3.4]
  R->>D: reads what pair kept here (Private repository, Computer, Session) [P3.4]
  alt pair still runs a session here [P3.4]
    R-->>O: refuses, naming each such session (Session) [P3.4]
    O->>U: asks them to stop pair with /pair:dn first, then start dog again (Session) [P3.4]
  else pair runs no session here [P3.4]
    alt pair kept no name here [P3.4]
      R-->>O: gives no name (Private repository) [P3.4]
      O->>U: asks which private repository keeps their work (Private repository) [P3.4]
      U->>O: names it (Private repository) [P3.4]
      O->>R: keeps the name (Private repository) [P3.4]
    else pair kept the name [P3.4]
      R-->>O: gives the name taken over (Private repository) [P3.4]
    end
    O->>R: asks the arrangements for every piece and each piece's own (Arrangement) [P3.4]
    opt an arrangement speaks of what pair does [P3.4]
      O->>U: puts each list that holds one, with such an arrangement said of what rn or dog does now, as S2 does (Arrangement) [P2.4]
      U->>O: agrees, or says what to change (Arrangement) [P2.4]
      O->>R: keeps each list anew, as S2 does (Arrangement) [P2.4]
    end
    Note over U,D: the start goes on as the pick-up of S3, each piece started anew [S3]
  end
```

Strategies:

- At its first start on a computer, dog takes into its own data folder the private repository's
  name and this computer's name that pair kept there, and leaves pair's data folder as it was. It
  takes over no session of pair's, and refuses while pair still runs one here, so that the user
  stops pair with `/pair:dn` first and dog's pick-up starts each piece anew. [P3.4, S6]\
  Intent: the user names nothing again, each piece that pair ran goes on from all it pushed with
  dog's text in its rn, and a takeover that stops halfway goes again at the next start.\
  Over: asking the user again, as they gave pair the name; reading pair's data folder at each
  start, as Claude Code deletes it when the user uninstalls pair; adopting a running session of
  pair's, as its rn never got dog's text, and so lacks the evaluations and how to ask dog for a
  review; moving the folder, as a takeover that stopped halfway would leave neither plugin its
  data.
- At the takeover, dog puts to the user each list of arrangements that speaks of what pair does,
  for every piece or for a piece that this computer may write, said of what rn or dog does now, and
  keeps it once they agree, as S2 keeps a list. [P3.4, P2.4]\
  Intent: rn reads no arrangement as an act of a plugin that no longer runs, and each arrangement
  stays in words that the user agreed to.\
  Over: keeping them as written, as rn would take an act of pair's for its own or for no one's;
  rewording them unasked, as every piece would then go by words the user never saw.

### Deployment

![dog's deployment](images/deployment.svg)

The user installs dog from ccpm's marketplace, which installs rn with it, on a computer that holds
what rn needs, and types `/dog:up` in Claude Code. At its first start on a computer, dog takes the
private repository's name over from pair's data folder there, or asks the user for it.

Strategies:

- dog keeps the private repository's name, which it takes over from pair or asks of the user at its
  first start on a computer, in dog's data folder there, and the records script reads it at each
  start. [P2.1, P3.4]\
  Intent: the user starts dog with nothing to set, and changes the repository by telling dog.\
  Over: a setting of dog's in Claude Code, as dog would do nothing until the user learned how to
  set it; a name built into dog, as dog works the same for anyone.
- dog keeps the clone of the private repository, and what holds for one computer alone, in dog's
  data folder. [P2.1, P3.3]\
  Intent: both outlast each conversation and each update, with nothing to set up, and what holds
  for one computer stays out of the private repository.\
  Over: a folder that the user picks, as it's one more thing to keep on each computer.
- Each piece's session and worktree runs in herdr where the user has it. Where they don't, a
  session runs as a background session of Claude Code's, in a worktree that the sessions script
  makes. [P4.2, P4.1]\
  Intent: the user opens and talks with each session in the tools they already use, as herdr shows
  only the worktrees that it makes, and needs nothing more without herdr.\
  Over: a session that runs only for dog, as the user couldn't talk with it.
- Each of the user's computers moves from pair to dog, and the user uninstalls pair there, with no
  way back to pair. dog's records need not stay readable by pair. [P2.1]\
  Intent: no evaluation is lost, as a pair that keeps `knowledge.json` writes it whole without the
  evaluations, and dog's records take the form that dog needs.\
  Over: records that pair reads too, as the user decided that dog doesn't go back to pair.

### Directory structure

```text
plugins/dog/                          what Claude Code installs for the user, with rn as its dependency
├── .claude-plugin/plugin.json
├── skills/
├── agents/
├── hooks/hooks.json
└── domain/
    ├── orchestrator.md
    ├── evaluator.md
    ├── ci-agent.md
    ├── schemas/
    └── scripts/
        ├── records/
        ├── sessions/
        └── watch/

dev/dog/                              what only dog's developers use
├── architecture.md
├── images/
└── tests/

<dog's data folder>/                  what dog keeps on each computer, outlasting its updates

<private repository>/                 the user's own, private, on GitHub
├── README.md                         what the repository holds and why, where no one wrote one
├── knowledge.json                    the user's values, and the evaluations and arrangements for every piece
├── work/<owner>/<repository>/        each piece under way
└── archive/<owner>/<repository>/     each piece ended
```

## Test strategy

| Check | Test target | Kind | When | Exit criteria or measure |
|---|---|---|---|---|
| Lint | Parts | Quality | During the work | 0 findings. |
| Static analysis | Parts | Quality | During the work | 0 findings. |
| Complexity analysis | Parts | Quality | During the work | Each limit at the default of the tool that checks it. |
| Unit testing | Parts | Quality | During the work | Every case passes. |
| Code coverage | Parts | Quality | During the work | 100% statement (C0) and branch (C1) coverage. |
| Data compatibility testing | Parts | Quality | During the work | dog reads, without loss, each piece's record and each `knowledge.json` that pair wrote, and each data folder that pair kept. |
| Security testing | Architecture | Quality | During the work | Each write into the private repository other than by the records script, and each that holds a token, a key, or a password, is refused. |
| Contract testing | Architecture | Quality | Apart from the work | For each recorded step, each outside program that dog's scripts run gives the same result as its double. |
| Scenario testing | Product | Quality | At stages | The user's E2E run reaches its result with no stop that a fault caused: `/dog:up` brings back a real piece's worktree, rn there starts with the values, evaluations, and arrangements, a review that the user asks for in the piece's session comes back to it, `/dog:dn` stops, and `/dog:up` again goes on from where it stopped. |
| Installation testing | Product | Quality | At stages | Once ccpm's marketplace lists dog, it installs with rn by its README's commands in a fresh home. |
| Configuration testing | Product | Quality | During the work | Every case passes on Python 3.9 and on the newest Python, and each case of how a session runs passes with each way of running sessions that dog supports. |
| Conformance and compliance testing | Product | Quality | During the work | Claude Code's strict check of the plugin passes. |
| Migration testing | Product | Quality | At stages | dog's first start on a computer where pair ran takes over the private repository's name and this computer's name, asks the user for neither, refuses while pair runs a session here, puts to the user each list of arrangements that speaks of what pair does, said of what rn or dog does now, starts each piece that pair ran anew, and leaves pair's data folder as it was, so that a takeover that stops goes again at the next start. No move back, as the user decided that dog doesn't go back to pair. |
