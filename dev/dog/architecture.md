# dog architecture

## User stories

Each story serves the objective and the key result of [dog's product vision](product-vision.md) that
its group names. Where a story of the first group and one of the second pull apart, the first
group's holds, as its key result comes first.

- Each piece as the user means it, with nothing said again (O1, KR1.1)
  - S2: the user wants each piece to go by what they value, what they check before each merge, and
    how they said their work goes, such as which model each part runs on. They want to say each
    once, for every piece or for that piece, and never again to a piece.
  - S4: the user wants a review of a piece's pull request before they merge it, made as they would
    make it, by what they check before each merge, when they ask for it while they talk with the
    piece.
- The user's time kept for what they alone can decide (O1, KR1.2)
  - S1: the user wants several pieces of their work going at once, from their request to the merge,
    with nothing of an ended piece left for them to clear up. They want to talk each through with rn
    in a place of its own, in the tools they already have, with or without
    [herdr](https://github.com/herdrdev/herdr), a terminal workspace manager for AI coding agents.
  - S3: the user wants to stop their work for now, all of it or some pieces alone, and pick it up
    later, on any of their computers, each piece in its own place where it stood.
  - S5: the user wants each CI failure on their pieces' pull requests mended, up to the merge of the
    mend, without explaining to anyone how to look into the failure.

## Solution strategy

### Principles

dog readies a place of its own for each piece of the user's work, where the user talks with rn
themselves and rn already has all that they said once, and keeps in a repository of the user's own
what any conversation on any of their computers needs to pick the piece up where it stood.

dog follows [the plugin guide](../../.claude/rules/plugin-development.md), and runs each piece
of work through rn by [rn's own principles](../rn/architecture.md#principles). The principles below
are what dog adds. The user decided that they talk with each piece's rn themselves, in the piece's
own session. That decision is the reason for each departure from the guide, and each strategy that
departs says so.

- P1: the user's own talk with each piece
  - P1.1: the user talks with each piece's rn in the piece's own place, and dog answers no point of
    a piece in their stead.
  - P1.2: dog speaks to a piece's session as its user only to start rn with what the user said
    once, to give that again when the session starts again or Claude Code renews its context, and
    to stop rn. dog tells a session everything else as another session.
  - P1.3: only the user marks a piece's pull request ready or merges it.
  - P1.4: dog does nothing that others see or that can't be undone until the user says yes to that
    act. Two kinds of act need no yes of their own: the mends of CI failures, which the user said
    yes to once for all, and clearing up a piece whose pull request was merged or closed, as the
    pull request still holds its work. Work that nothing else would hold goes only once the user
    confirmed its loss.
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
  - P2.5: the values are the few that the user holds, in words they agreed to. dog keeps no rule for
    each case among the values or beside them, as such rules pile up until no one can use them.
  - P2.6: a change to what the user said once reaches each piece the next time its rn starts or
    Claude Code renews its context, and the user says nothing of it to the piece.
  - P2.7: no secret enters the private repository by dog's writes.
  - P2.8: which model each part runs on is said for every piece too, and where the user has said
    none, dog asks once as it starts.
  - P2.9: each piece's session, and each role that dog starts, runs on the model set for it, over
    what the user's settings for Claude Code give it, unless a setting of theirs forces one model on
    every role.
  - P2.10: a model that the user names to a piece's rn for its work holds there over the one that dog
    gave, for rn's parts in that piece alone.
- P3: nothing lost between conversations and computers
  - P3.1: dog keeps each change to the private repository on the computer at once, and the change
    reaches every other computer with the first send that the network lets through.
  - P3.2: a piece runs on one computer at a time, and moves to another only once a stop has left
    all it made on GitHub.
  - P3.3: a start of dog on any computer brings back each active piece's place where the piece
    stood, with rn going on in it. It leaves out each piece that runs on another computer, and each
    whose pull request was merged or closed meanwhile.
  - P3.4: a stop leaves each piece under way whole on GitHub with how far it got, keeps the
    piece's worktree on the computer for its next start there, and leaves no worktree of its mends.
  - P3.5: each piece is active or inactive by the user's word alone, and active from its start. An
    inactive piece runs on no computer, and its worktree and branch stay as they are, until the user
    takes it up again.
- P4: a place of its own for each piece
  - P4.1: each piece answers one request, on a branch, in a worktree, and in a session of its own.
  - P4.2: dog works the same whatever the user runs their sessions in, and needs nothing beyond
    Claude Code and what rn needs.
  - P4.3: a piece ends once its pull request is merged or closed, or once the user has it removed.
    Its session, its worktree, and its branch then go, and so do its mends. None of their branches
    stays on GitHub either.
  - P4.4: each other piece of the same repository on the computer takes in what a piece's merge
    brought to the branch it went into, with rn settling each conflict with the user.
  - P4.5: before rn starts in a piece's worktree, the worktree has the environment that its
    repository's own developer documents describe. This holds at each start, even on a computer made
    anew, and rn there hears of what stays missing.
- P5: reviewed as the user would, when the user asks
  - P5.1: when the user asks in a piece's own conversation for a review of its pull request before
    the merge, dog has the pull request reviewed, and the review comes back to that conversation.
  - P5.2: one who didn't make the pull request reviews it, by the user's values and arrangements and
    by each check that the user named. What the user said for that piece counts as much as what they
    said for every piece.
  - P5.3: dog hands on each review as it came, and weighs none of it.
- P6: mends of CI failures, made with no help from the user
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
  - P6.7: a failure on the pull request of a piece that runs on no computer waits until the piece
    runs again.

### Concept model

![dog's concepts](images/concept-model.svg)

- Private repository\
  Holds what the user said once and where each piece stands, for every computer of the user's and
  no one else.
- Value\
  One thing that the user values in their work, in their own words: the measure of each point of a
  piece and of each review.
- Evaluation\
  One thing that the user checks before each merge, as they settled it: for every piece, or for one
  piece alone, where it holds over one for every piece.
- Arrangement\
  One sentence on how a piece's work goes, as the user settled it: for every piece, or for one
  piece alone, where it holds over one for every piece.
- Piece of work\
  One request run through rn, from its start until it ends, with how far it got: active, so that it
  starts and stops with dog, or inactive, at rest until the user takes it up again.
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
  What one who didn't make a pull request found in it by using it as the user would before its
  merge: each fault that the user would meet, and each part of their use that stayed untried.
- CI failure\
  A check of CI that failed on a commit of a piece's open pull request, kept as one thing so that
  it's mended once.
- Mend\
  A change that undoes the CI failures of one piece's branch, made apart from the piece until the
  piece takes it in.

Strategies:
- The private repository is a private GitHub repository of the user's, written on one branch.
  [P2.1]\
  Intent: every computer of the user's reaches the same records, and no one else does.\
  Over: Claude Code's auto memory or a folder on the computer, as no other computer reads either; a
  branch for each change, as the next conversation wouldn't see the change until a merge.
- The values, and the evaluations and arrangements for every piece, lie in one JSON file checked
  by a schema. [P2.1, P2.5]\
  Intent: each start of rn and each review takes all that the user said for every piece from one
  read.\
  Over: a file of Markdown, as only JSON lets a script check the form.
- Each piece has a record of its own, which keeps whether the piece is active, the computer that
  runs it, the piece's own evaluations and arrangements, and its progress, and moves among the ended
  once the piece ends. A record that doesn't say whether its piece is active is an active piece's.
  [P3.1, P3.2, P3.3, P3.5]\
  Intent: no two computers write the same file, any start brings each active piece back as it stood
  and leaves each inactive one at rest, and the ended stay for the user to look back on.\
  Over: one file of all pieces, as two computers' writes would clash in it; whether a piece is
  active kept on one computer alone, as a start on another would bring back a piece set aside.
- dog keeps the values in the user's own words. It writes everything else that it keeps in the
  private repository in English, in its own words of fact, never in words that the user or a session
  said. [P2.5, P2.7, P3.3]\
  Intent: rn and each review judge by the values as the user put them, while the rest holds only
  what's settled and where the piece stood, and no secret said in a talk reaches it.

### Components

![dog's components for each piece's place](images/components-places.svg)

![dog's components for reviews and mends](images/components-reviews.svg)

- orchestrator (prompt)\
  Readies and keeps each piece's place on this computer, keeps what the user says once, and brings
  each review and each mend to the piece it's for.
- evaluator (prompt)\
  Reviews a piece's or a mend's pull request whole, as the user would before its merge.
- CI agent (prompt)\
  Mends a piece's CI failures from what CI's records show, apart from the work that fails.
- records (script)\
  Holds the private repository and what dog keeps of the user on this computer: the form of each
  record, no secret in it, the same contents on every computer, and what each piece's rn is given.
- sessions (script)\
  Holds how each piece's session and worktree, and each mend's worktree, run on this computer, with
  herdr or with Claude Code alone, and how all of them go once the piece ends, with no work lost
  unconfirmed.
- knowledge (hook)\
  Hands the sessions script each start, each compaction, and each clear of a piece's session, so
  that rn there keeps all that the user said once.
- watch (script)\
  Finds, with no model, each change of a piece's pull request that dog acts on: a new CI failure, a
  mend that CI passed, and a merge or a close, and each time that it can't reach GitHub.

Strategies:
- Each piece runs in a session of its own, where the user talks with rn, and dog's conversation
  takes no part in a piece's points. This departs from the guide's
  [A plugin that uses another](../../.claude/rules/plugin-development.md#a-plugin-that-uses-another),
  which has the orchestrator follow the other plugin's skill in its own conversation. [P1.1, P4.1]\
  Intent: the user talks with rn as rn was built for, and pieces go on at once, each with its own
  context.\
  Over: dog answering each session's points in the user's place, as such answers judge shallowly
  and cause rework; rn's skill in dog's conversation, as it runs one piece at a time.
- The sessions script gives a session only two things as its user's input: rn's start and rn's stop.
  rn's start carries the piece's text. The text holds the user's values, each evaluation and
  arrangement that holds for every piece or for this piece, and how to ask dog's conversation for a
  review. [P1.2, P2.2]\
  Intent: rn takes what the user said once as its user's own, by its own steps.\
  Over: a message from dog's conversation, as Claude Code runs no command in one and rn takes no
  decision from one; a file in the worktree, as rn reads none.
- The knowledge hook has the piece's text given again at each start, each compaction, and each clear
  of a piece's session. [P2.2, P2.6]\
  Intent: rn keeps all that the user said once through a run that outlasts its context and in a
  session that the user starts again by hand, and a change kept since its start reaches it.\
  Over: starting the session anew once its context grows large, as dog would need a notice at each
  turn's end to see how large it grew.
- The records script alone makes each piece's text and writes the private repository, committing
  each write at once and sending one that can't be sent with the next. [P2.2, P3.1]\
  Intent: each record has one writer that checks its form, and a write made offline reaches the
  other computers once it can.
- The records script refuses each write that holds a secret. [P2.7]\
  Intent: no secret that dog writes reaches the private repository.\
  Over: the push protection of GitHub, as it covers a private repository only for an organization
  that pays for it; a hook that refuses each write into the private repository by any other way.
  Such a hook would run at each Write, Edit, and Bash of every session on the computer, refuse even
  a read that names the private repository, and stop the call wherever the hook itself failed.
- The sessions script alone holds how sessions and worktrees run. [P4.2]\
  Intent: dog works the same with herdr and without it, and a change to either touches one part.
- A piece's session asks dog's conversation for a review by a message between sessions, and dog
  sends the review back to that session. [P5.1, P1.2]\
  Intent: the user asks where they talk about the piece, and the result comes back there.\
  Over: the user asking in dog's conversation, as they would leave the talk about the piece; the
  piece's session starting the evaluator itself, as rn starts only its own roles.
- The evaluator and the CI agent run as background subagents of dog's conversation, as the guide
  has roles run. [P5.1, P6.4]\
  Intent: a role's end wakes dog's conversation, which acts on it at once.
- The watch, a script with no model, runs for as long as dog's conversation does. It looks at the
  pull requests of the pieces that run on this computer and of their mends, as often as GitHub's
  rate limit allows up to every few minutes, and each finding wakes the conversation. [P6.1, P6.7]\
  Intent: dog meets each failure within minutes, spends nothing while nothing changes, and mends it
  on the computer whose session takes the mend in.\
  Over: every open pull request of the repositories, as a pull request that no piece holds has no
  conversation to hear of it; a fixed interval, as the user's other use of GitHub shares the one
  limit.
- The CI agent makes each mend in a worktree of its own, on a branch cut from the failing branch,
  with a pull request into it, and one mend at a time mends a branch. This departs from rn's pull
  request into main. [P6.4, P6.5]\
  Intent: the mend reaches the work only by a merge that dog checked, and main's required review
  doesn't hold it up.\
  Over: a commit on the failing branch, as it would clash with the session's own; a pull request into
  main, as it would wait on the user's review; a mend for each failure, as two mends of one branch
  would clash.
- The CI agent reads what the pull request's plan expects from rn's records on its branch. [P6.3]\
  Intent: a failure that the work waits for costs no mend.
- A new evaluator reviews each mend's pull request once CI passes on it, and the orchestrator
  merges the mend once the evaluator finds no fault. [P6.4, P6.5]\
  Intent: a mend reaches the work only once one who didn't make it has reviewed it.\
  Over: the CI agent merging its own, as it made what it would check.

### Sequences

#### S1: a piece from its request to its merge

The start:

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
  else the session can start here [P4.1]
    O->>S: readies its worktree, with no session in it (Session) [P4.5]
    S-->>O: gives where its worktree lies (Session) [P4.5]
    O->>O: sets the worktree up as the repository's own developer documents say, giving the computer what it can that the setup lacks (Repository) [P4.5]
    O->>R: records that the piece runs here, sent at once (Piece of work) [P3.2]
    alt another computer runs the piece [P3.2]
      R-->>O: refuses, naming that computer (Piece of work) [P3.2]
      O->>U: says where the piece runs (Piece of work) [P3.2]
    else the piece runs here now [P3.2]
      O->>R: asks what the piece is given (Piece of work) [P2.2]
      R-->>O: gives the piece's text (Value, Evaluation, Arrangement) [P2.2]
      O->>S: starts its session in the worktree, with rn's start, the request, the text, and claude's options, the model set for rn's orchestrator among them (Session) [P4.1, P2.9]
      alt the session fails to start, such as at a question that Claude Code asks first [P4.2]
        S->>R: takes back the record that the piece runs here, sent at once (Piece of work) [P3.2]
        S-->>O: says what stopped it, such as where to answer the question once, and keeps the worktree (Session) [P4.2]
        O->>U: asks them to settle it, then records that the piece runs here and starts its session again (Session) [P4.2]
      else the session starts [P4.1]
        S->>P: gives rn's start, the request, and the text, as its user's (Value, Evaluation, Arrangement) [P1.2]
        S-->>O: gives where its worktree lies (Session) [P4.1]
        opt something stays missing after the setup [P4.5]
          O->>P: tells, as another session, what's missing and what the setup said (Session) [P4.5]
        end
        O->>W: has it watch the piece's pull request too (Pull request) [P6.1]
        O->>U: says where to talk with the piece (Session) [S1]
      end
    end
  end
```

The talk and the end:

```mermaid
sequenceDiagram
  actor U as user
  participant P as piece's session
  participant W as watch
  participant O as orchestrator
  participant S as sessions
  participant Q as other piece's session
  U->>P: talks with rn about the piece, up to the merge (Piece of work) [P1.1]
  alt the user merges the pull request [P1.3]
    U->>P: marks the pull request ready and merges it (Pull request) [P1.3]
    W->>O: finds the piece's pull request merged (Pull request) [P4.3]
    O->>S: ends the piece, as the last figure of S1 shows (Piece of work) [P4.3]
    loop each other piece's session of the same repository here [P4.4]
      O->>Q: tells, as another session, to take in the branch that the merge went into (Pull request) [P4.4]
      Q->>U: settles each conflict with the user (Piece of work) [P4.4]
    end
  else the pull request is closed without a merge [P4.3]
    W->>O: finds the piece's pull request closed (Pull request) [P4.3]
    O->>S: ends the piece, as the last figure of S1 shows (Piece of work) [P4.3]
  end
```

A piece removed on the user's word, active or inactive:

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant R as records
  participant GH as GitHub
  participant S as sessions
  U->>O: has a piece removed (Piece of work) [P4.3]
  O->>R: asks which computer runs it (Piece of work) [P3.2]
  R-->>O: names the computer, or none (Piece of work) [P3.2]
  alt another computer runs the piece [P3.2]
    O->>U: says where the piece runs, to have it removed there (Piece of work) [P3.2]
  else it runs here or on no computer [P4.3]
    O->>GH: reads whether its pull request is open (Pull request) [P1.4]
    opt its pull request is open [P1.4]
      O->>U: says that the removal closes it, and asks whether to go on (Pull request) [P1.4]
      U->>O: goes on, or keeps the piece as it stands (Piece of work) [P1.4]
    end
    opt no pull request is open, or the user goes on [P4.3]
      O->>S: ends the piece, as the last figure of S1 shows (Piece of work) [P4.3]
    end
  end
```

What each end does:

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant C as CI agent
  participant S as sessions
  participant GH as GitHub
  participant R as records
  opt a CI agent works on a mend of the piece [P4.3]
    O->>C: stops it (Mend) [P4.3]
  end
  O->>S: ends the piece with its mends (Piece of work, Mend) [P4.3]
  S->>GH: reads what it would still hold once their branches are gone (Piece of work, Mend) [P1.4]
  alt GitHub can't be reached [P1.4]
    S-->>O: says so, having removed nothing (Piece of work) [P1.4]
    O->>U: says that the piece ends once GitHub is reached again (Piece of work) [P1.4]
  else GitHub would hold all of their work [P4.3]
    S->>GH: deletes the branch of each mend, then the piece's (Mend, Piece of work) [P4.3]
    S-->>O: says that it ended the session, and removed each worktree and each branch (Session, Mend) [P4.3]
    O->>R: moves the piece among the ended (Piece of work) [P4.3]
  else some of their work would be lost [P1.4]
    S-->>O: refuses, having removed nothing, and names that work (Piece of work, Mend) [P1.4]
    O->>U: names that work, and asks whether it may go (Piece of work, Mend) [P1.4]
    alt the user confirms the loss [P1.4]
      U->>O: confirms it (Piece of work, Mend) [P1.4]
      O->>S: ends the piece as above, with the loss confirmed (Piece of work, Mend) [P4.3]
    else the user keeps the work [P1.4]
      U->>O: keeps it, and the piece stays as it stands (Piece of work) [P1.4]
    end
  end
```

Strategies:
- dog records that a piece runs here only once the checks that its session can start here have
  passed, and dog has readied and set up its worktree. Where the session then fails to start, the
  sessions script takes that record back and keeps the worktree. [P3.2, P4.1]\
  Intent: no record holds a piece on a computer where no session runs it.
- The sessions script readies a piece's worktree apart from the start of its session, and holds no
  setup. Where a worktree of the user's checkout already holds the piece's branch, such as one made
  before dog, the script readies that worktree in place of a new one, opened in herdr where herdr
  runs it.
  [P4.5, P4.2]\
  Intent: the setup runs in the piece's one worktree before rn starts there.
- Before each start of a piece's session, in a new worktree or in one that a stop kept, the
  orchestrator reads the repository's own developer documents, such as the installation in its
  README, and runs the setup they give in the worktree. Where the setup lacks something that the
  orchestrator can give the computer, such as a system library, the orchestrator gives it. Where
  something stays missing, the orchestrator still starts the session, and tells rn there, as another
  session, what's missing. [P4.5, P1.2]\
  Intent: a piece's first commit or push works even after the computer is made anew, for any of
  the user's repositories, and the user sets nothing up by hand.\
  Over: a setup kept by dog for each repository, as it would go stale as each repository changes
  and cover only the repositories that the user named to dog; a script that runs the setup, as each
  repository says its setup in its own words and only a model can read and mend it; finding
  whether the computer was made anew, as a setup that finds nothing missing ends quickly; leaving
  the setup to rn, as the user decided that dog sets it up before rn starts.
- Each piece's session starts with the launch options of claude that dog's own conversation started
  with, except those that belong to that conversation alone. An option that an arrangement gives
  holds over them, and one that the piece's own arrangement gives holds over one for every piece.
  The model that an arrangement sets for rn's orchestrator is such an option. The orchestrator
  judges which options these are. The sessions script passes them to claude as given, and adds only
  dog's own `--plugin-dir`. [P2.1, P2.3, P2.9, P4.2]\
  Intent: the user sets every piece by starting dog once as they want, such as with rn from another
  worktree, and reconfigures no session by hand.\
  Over: a list or a parser of claude's options in the script, as it would go stale as Claude Code
  changes; a record of its own for options, as an arrangement already holds what the user says of
  every piece or of one.
- The model of each part is an arrangement, set as an alias, such as `opus`. Where none for every
  piece is kept, dog recommends `opus` for rn's orchestrator and `sonnet` for every other role of rn
  and dog. dog's own conversation stays on the model that the user started it with. [P2.8]\
  Intent: the parts that judge each piece keep their quality, while the others spend less of the
  user's usage.\
  Over: a field of its own in the private repository, as an arrangement is already kept for every
  piece or for one and given to each piece's rn.
- The orchestrator starts the evaluator and the CI agent with the model that the piece's text sets
  for each as the Agent tool's model, and the piece's rn starts
  [its roles the same way](../rn/architecture.md#components). [P2.9]\
  Intent: one arrangement sets every part of a piece.\
  Over: a model in each role's definition, as dog would then choose it for the user.
- Where the user named to a piece's rn another model for its work, dog still starts that session on
  the model that dog holds, and rn there takes its own work's model, as
  [rn's S8](../rn/architecture.md#s8-the-model-each-part-runs-on) shows. [P2.10]\
  Intent: the work's model stays in the work's own records, and no other piece changes with it.
- At a piece's merge, dog tells each other piece's session of the same repository on the computer,
  as another session, to take in the branch that the merge went into, as the watch names it. rn
  there takes it in. A push to that branch other than a piece's merge isn't watched. [P1.2, P4.1,
  P4.4]\
  Intent: the pieces that run at once stay close to each merge, and rn settles each conflict with
  the user where they talk about the piece, while the worktree stays the session's.\
  Over: dog merging it into each worktree, as it would clash with rn's work there; the user taking
  it in by hand in each piece, as each merge would cost them that again; watching every push to the
  branch, as only a merge of a piece has a conversation that knows of it.
- Once a piece's pull request is merged or closed, or the user has the piece removed, the sessions
  script ends the piece whole in one act: its session, its worktree, its branch here and on GitHub,
  and the same of each of its mends, whichever computer made them. dog asks nothing about which of
  them goes. [P1.4, P4.3]\
  Intent: no ended piece leaves the user anything to decide about or to clear up.\
  Over: asking which of them goes where the pull request closed without a merge, as the user decided
  that an ended piece goes whole, and GitHub still holds a closed pull request's commits; removing
  each part by an act of its own, as a refusal midway would leave the piece half gone.
- Before it removes anything, the sessions script looks for work that would be lost: changes not
  committed, and commits, here or on the branches that go, that neither a pull request on GitHub nor
  a branch that stays there holds. Where it finds any, it refuses and names them, and goes on only
  once told that the user confirmed the loss. What git ignores doesn't count as work. [P1.4]\
  Intent: no work is lost unasked, and no end asks the user where nothing would be lost.\
  Over: going by the branches on GitHub alone, as a squash merge whose branch GitHub deleted leaves
  no branch with the piece's commits, though its pull request holds them; counting the piece's own
  branch on GitHub as holding a commit, as a commit pushed after the pull request closed is only
  there and goes with it; counting what git ignores, as each setup leaves such files, so that every
  end would ask.
- At an end, the branches of the mends on GitHub go before the piece's own. [P4.3, P6.4]\
  Intent: each mend's pull request closes with the piece.\
  Over: the piece's branch first, as GitHub then moves each open pull request into a merged branch
  onto the branch that the merge went into.
- Where the user has a piece removed whose pull request is still open, dog says first that the
  removal closes it, and goes on once the user says so. [P1.4]\
  Intent: the user closes no pull request unknowingly.

#### S2: what the user says once

The user's word kept:

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant R as records
  U->>O: says what they value, or that an evaluation or an arrangement holds for every piece or for one piece (Value, Evaluation, Arrangement) [S2]
  O->>U: puts the whole list as it'd be kept (Value, Evaluation, Arrangement) [P2.4]
  alt the user changes it [P2.4]
    U->>O: says what to change (Value, Evaluation, Arrangement) [P2.4]
  else the user agrees [P2.4]
    U->>O: agrees (Value, Evaluation, Arrangement) [P2.4]
    alt a value, or for every piece [P2.4]
      O->>R: keeps the whole list anew (Value, Evaluation, Arrangement) [P2.1]
      O->>R: drops what now holds for every piece from the lists of each piece that runs here or on no computer (Piece of work) [P2.4]
    else for one piece [P2.3]
      O->>R: keeps the piece's own list anew (Evaluation, Arrangement) [P2.3]
    end
    alt the write holds a secret [P2.7]
      R-->>O: refuses, naming the line (Value, Evaluation, Arrangement) [P2.7]
    else GitHub can't be reached [P3.1]
      R-->>O: keeps it here, for the next write to send (Private repository) [P3.1]
    end
  end
```

The user's word given again, as a session starts again or Claude Code renews its context:

```mermaid
sequenceDiagram
  participant P as piece's session
  participant K as knowledge
  participant S as sessions
  participant R as records
  P->>K: starts again, or compacts or clears its context (Session) [P2.6]
  K->>S: hands on the start or the renewal (Session) [P2.2]
  S->>R: asks what the piece is given (Piece of work) [P2.2]
  R-->>S: gives the piece's text (Value, Evaluation, Arrangement) [P2.2]
  S-->>K: gives the text (Value, Evaluation, Arrangement) [P2.2]
  K-->>P: gives the text again (Value, Evaluation, Arrangement) [P2.2]
```

Strategies:
- dog puts to the user the whole list as it would keep it, and keeps it once they agree.
  [P2.4, P2.5]\
  Intent: every piece goes in the user's name only by words they read.\
  Over: keeping it unread, as pieces would go by words the user never saw.
- Once dog keeps what holds for every piece, it takes the same out of each piece's own that this
  computer may write. [P2.4, P3.2]\
  Intent: each piece holds only what holds for it alone, and a later change for every piece meets
  no old words in a piece.
- A change reaches each piece's rn at its next start or renewal, and dog tells no running session
  of it. [P2.6, P1.2]\
  Intent: each session goes on undisturbed.\
  Over: a message to each session, as rn takes no decision from another session.

#### S3: the work stopped or a piece set aside, and picked up on any computer

The stop of dog, which leaves each piece active:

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
  loop each piece that runs here [P3.4]
    O->>S: stops its session (Session) [P3.4]
    opt a turn runs in the session, and waits at no question [P3.4]
      S->>P: waits, up to a limit, for that turn to end (Session) [P3.4]
    end
    S->>P: gives rn's stop, as its user's (Session) [P1.2]
    opt something it made isn't on GitHub, rn's records with where the piece stands among it [P3.4]
      P->>GH: pushes it (Piece of work) [P3.4]
    end
    S->>P: waits, up to the limit, for the turn that took rn's stop to begin and end (Session) [P3.4]
    S->>GH: waits, up to the limit, until it holds all that the worktree holds (Piece of work) [P3.4]
    alt herdr refuses the stop at a question, or the limit passes first [P3.4]
      S-->>O: says that herdr refused, or names the turn that goes on or what isn't on GitHub (Session) [P3.4]
      O->>U: says what keeps the piece here (Piece of work) [P3.4]
    else rn has stopped, and all it made is on GitHub [P3.4]
      S-->>O: says that it ended the session and kept the worktree (Session) [P3.4]
      O->>GH: reads where the piece stands in rn's records on its branch (Piece of work) [P3.3]
      O->>R: keeps how far the piece got (Piece of work) [P3.3]
      O->>R: records that it runs on no computer, sent at once (Piece of work) [P3.2]
    end
  end
  O->>S: removes each mend's worktree, once its CI agent has ended and all it made is on GitHub (Mend) [P3.4]
  O->>W: stops the watch (Pull request) [P3.4]
  O->>U: says where each piece stood (Piece of work) [S3]
```

One piece set aside, while the others go on:

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant S as sessions
  participant R as records
  participant GH as GitHub
  U->>O: sets a piece aside (Piece of work) [S3]
  alt it runs here [P3.5]
    O->>S: stops its session, as at the stop of dog (Session) [P3.4]
    alt the stop doesn't go through, as at the stop of dog [P3.4]
      S-->>O: says what keeps the piece here (Session) [P3.4]
      O->>U: says what keeps the piece here, still active (Piece of work) [P3.4]
    else the session ended, and all it made is on GitHub [P3.4]
      S-->>O: says that it ended the session and kept the worktree (Session) [P3.4]
      O->>GH: reads where the piece stands in rn's records on its branch (Piece of work) [P3.3]
      O->>R: keeps how far the piece got (Piece of work) [P3.3]
      O->>R: records that it's inactive and runs on no computer, sent at once (Piece of work) [P3.5]
      O->>S: removes the worktree of each of its mends, once the mend's CI agent has ended and all it made is on GitHub (Mend) [P3.4]
      O->>U: says that the piece rests, and where it stood (Piece of work) [S3]
    end
  else it runs on no computer, or on another [P3.5]
    O->>R: records that it's inactive, sent at once (Piece of work) [P3.5]
    alt another computer runs it [P3.2]
      R-->>O: refuses, naming that computer (Piece of work) [P3.2]
      O->>U: says where the piece runs, to set it aside there (Piece of work) [P3.2]
    else it runs on no computer [P3.5]
      R-->>O: says that it's kept (Piece of work) [P3.5]
      O->>U: says that the piece rests, and where it stood (Piece of work) [S3]
    end
  end
```

The start of dog at a pick-up:

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant R as records
  U->>O: starts dog, on any computer (Private repository) [S3]
  opt no private repository is named on this computer [P2.1]
    O->>U: asks which of their private repositories keeps dog's records (Private repository) [P2.1]
    U->>O: names it (Private repository) [P2.1]
    O->>R: keeps the name on this computer (Private repository) [P2.1]
  end
  O->>R: syncs the private repository (Private repository) [P3.1]
  R-->>O: gives the values, and the evaluations and arrangements for every piece (Value, Evaluation, Arrangement) [P2.2]
  opt no values are kept [P2.5]
    O->>U: asks what few things they value (Value) [P2.5]
    U->>O: gives them, in their words (Value) [P2.5]
    O->>R: keeps them (Value) [P2.5]
  end
  opt no model is kept for some part [P2.8]
    O->>U: puts the arrangements for every piece as they'd be kept, with a model recommended for each such part (Arrangement) [P2.8]
    U->>O: agrees or changes them (Arrangement) [P2.8]
    O->>R: keeps them (Arrangement) [P2.8]
  end
  O->>R: keeps the name that other sessions reach dog's conversation by (Session) [P5.1]
```

Each active piece brought back, once dog has started:

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant R as records
  participant S as sessions
  participant P as piece's session
  participant W as watch
  participant GH as GitHub
  O->>R: lists the pieces under way (Piece of work) [P3.3]
  O->>GH: reads whether each one's pull request was merged or closed (Pull request) [P3.3]
  loop each piece under way [P3.3]
    alt it runs on another computer [P3.2]
      O->>U: says where it runs (Piece of work) [P3.2]
    else its pull request was merged or closed while dog didn't run [P3.3]
      O->>S: ends the piece as S1 does at its merge or its close (Piece of work) [P4.3]
    else it's inactive [P3.5]
      O->>U: says that it rests, and where it stood (Piece of work) [P3.5]
    else it runs here, with its session [P3.3]
      O->>P: tells, as another session, where dog's conversation now is, and to ask again for each review that didn't come back (Session) [P5.1]
    else it runs here without its session, or on no computer [P3.3]
      O->>S: checks that its session can start here, as in S1 (Session) [P4.1]
      alt the session can't start here [P4.1]
        O->>U: asks what S1 asks, and leaves the piece where it runs (Session) [P4.1]
      else the session can start here [P4.1]
        O->>S: readies the worktree that a stop kept here, or else a new one, from all it pushed (Session) [P3.3]
        O->>O: sets the worktree up as in S1 (Repository) [P4.5]
        O->>R: records that it runs here, sent at once (Piece of work) [P3.2]
        O->>R: asks what the piece is given (Piece of work) [P2.2]
        O->>S: starts its session in the worktree, with rn's start, the text, and claude's options as in S1 (Session) [P3.3]
        alt the session fails to start, as in S1 [P4.2]
          S->>R: takes back the record that the piece runs here, as in S1 (Piece of work) [P3.2]
          S-->>O: says what stopped it, and keeps the worktree, as in S1 (Session) [P4.2]
          O->>U: asks what S1 asks (Session) [P4.2]
        else the session starts [P3.3]
          S->>P: gives rn's start and the text, as its user's (Value, Evaluation, Arrangement) [P1.2]
          opt something stays missing after the setup [P4.5]
            O->>P: tells, as another session, what's missing, as in S1 (Session) [P4.5]
          end
        end
      end
    end
  end
  loop each worktree kept here whose piece isn't under way [P4.3]
    O->>R: asks whether the piece is among the ended (Piece of work) [P4.3]
    alt it ended, such as on another computer [P4.3]
      O->>S: ends what it left here, as S1 does, its record moved already (Piece of work) [P4.3]
    else it never started [P1.4]
      O->>U: says where its worktree lies, to start the piece or have it removed (Piece of work) [P1.4]
    end
  end
  O->>W: has it watch the pull requests of the pieces here (Pull request) [P6.1]
  O->>U: says where each piece stands, and where to talk with each (Session) [S3]
```

An inactive piece taken up again:

```mermaid
sequenceDiagram
  actor U as user
  participant O as orchestrator
  participant R as records
  participant S as sessions
  U->>O: takes a piece up again, on any computer (Piece of work) [S3]
  O->>R: records that it's active, sent at once (Piece of work) [P3.5]
  alt another computer runs it, taken up there already [P3.2]
    R-->>O: refuses, naming that computer (Piece of work) [P3.2]
    O->>U: says where the piece runs (Piece of work) [P3.2]
  else it runs on no computer [P3.5]
    R-->>O: says that it's kept (Piece of work) [P3.5]
    O->>S: brings that piece alone back, as a start of dog does (Session) [P3.3]
    O->>U: says where to talk with the piece (Session) [S3]
  end
```

Strategies:
- `/dog:dn` ends a session as soon as the turn that took rn's stop has ended and GitHub holds all
  that its worktree holds, whether or not rn had anything to push. [S3, P3.4]\
  Intent: every piece lies whole on GitHub for a pick-up anywhere, and the user waits for nothing
  once rn has stopped.\
  Over: waiting for a push since rn's stop, as none comes where GitHub already holds everything;
  going by the worktree alone, as it can match GitHub before rn's turn begins or while it runs;
  waiting for the session to say that it stopped, as no part of dog hears what a session says.
- The sessions script lets a turn that runs in the session end before it gives rn's stop, but waits
  for no answer where the turn waits at a question. Outside herdr, the session is then stopped at
  its question, which ends that turn, and woken with rn's stop. herdr refuses a word at a question,
  so there the script ends at once with herdr's refusal, and the session goes on waiting. Once the
  stop is given, the script waits until the state that herdr or Claude Code gives of the session
  shows that the turn that took the stop began, and then that it ended. A session that's already
  gone, as the user deleted it in Claude Code's agent view, takes no stop and has no turn to wait
  for. [P3.4, P4.2]\
  Intent: whatever runs the session, the end that dog goes by is the end of rn's own stop, and the
  user who stops dog isn't kept waiting on a question that they left for now.\
  Over: waiting for the answer to a question, or refusing the stop there outside herdr too, as
  either keeps the user from a stop that can go through; giving rn's stop while a turn runs, as
  herdr may take that turn's end for the stop's, and a background session of Claude Code's takes the
  word only after a stop that would cut the turn short; taking the first state that shows no turn
  after the stop is given, as each tool still shows none for a moment before the turn begins; a hook
  that tells of each turn's end, as the state already shows it.
- `/dog:dn` keeps each piece's worktree, and the next `/dog:up` on that computer starts the piece's
  session in it, brought up to all that GitHub holds of the branch. [S3, P3.3, P3.4]\
  Intent: the user keeps their place in each piece's worktree, such as what git ignores, across a
  stop, as the user decided that a removed worktree costs them.\
  Over: removing the worktree at each stop, as each start would make it anew without what the user
  left in it.
- The user sets a piece aside by the stop that `/dog:dn` gives each session, for that piece alone,
  and dog records the piece as inactive only once the stop has gone through. [S3, P3.4, P3.5]\
  Intent: an inactive piece lies whole on GitHub, so that the user can take it up again on any of
  their computers.\
  Over: ending the session at once, as what it hadn't pushed would lie on one computer alone.
- `/dog:dn` leaves each piece active, and `/dog:up` passes over each inactive piece and names it to
  the user. The records script refuses to record that an inactive piece runs on a computer, so the
  user's word to take the piece up is recorded before the piece starts. [P3.3, P3.5]\
  Intent: a piece at rest stays so over any number of stops and starts, and the user still knows
  what they can take up again.
- The pull request of a piece that no session runs, stopped or inactive, is looked at by the next
  `/dog:up` or as the piece is taken up again, and the watch leaves it out. [P3.3, P4.3]\
  Intent: a piece whose pull request closed while it rested ends without the user asking for it.
- `/dog:up` also clears each worktree that a stop kept on that computer for a piece that has ended
  since, as S1 does at the piece's end. It leaves the worktree of a piece whose first session never
  started, and tells the user of it. [P1.4, P4.3]\
  Intent: a piece that went on and ended on another computer leaves nothing on this one either.\
  Over: going by the pieces under way alone, as a piece that ended elsewhere is no longer among
  them, and neither is one that never started, whose worktree the user may have made before dog.
- Where herdr runs a piece's session, `/dog:dn` ends the session by Claude Code's own `/exit`, which
  leaves herdr's workspace. The next start has herdr open the worktree, which gives the workspace
  that still holds it, or a new one where the user closed it. [S3, P3.3, P3.4]\
  Intent: the user keeps their place in herdr too across a stop.\
  Over: a command of herdr's to end the session, as herdr ends an agent only by closing its pane or
  its workspace.
- A conversation of dog's that ends without `/dog:dn` leaves each session running, and the piece's
  text has rn tell the user that `/dog:up` starts dog's conversation again. [S3, P5.1]\
  Intent: closing a window costs no piece its run, and the user hears why a review doesn't come.
- At its first start on a computer, dog asks the user which private repository keeps its records,
  and runs nothing else until it keeps the name. [P2.1]\
  Intent: every later step reads or writes the one repository that the user named, and no later
  start on that computer asks again.
- `/dog:up` brings back every active piece that may run here, with no word asked. [P3.3]\
  Intent: the user picks the work up by one command.\
  Over: asking which pieces to start, as the user decided that a start brings back each active
  piece.
- The records script sends at once each record of which computer runs a piece and of whether the
  piece is active, and refuses it when GitHub says that another computer runs the piece, or can't be
  reached. [P3.2, P3.5]\
  Intent: when two computers start the same piece at once, one alone goes on with it, and no
  computer starts a piece that the user set aside on another.\
  Over: telling the other computer to stop, as it may be off.

#### S4: a pull request reviewed before its merge

```mermaid
sequenceDiagram
  actor U as user
  participant P as piece's session
  participant O as orchestrator
  participant R as records
  participant E as evaluator
  U->>P: asks for a review of the pull request before the merge (Pull request) [S4]
  alt dog's conversation doesn't run [P5.1]
    P->>U: says that dog's conversation doesn't run, and that /dog:up starts it, as the piece's text says (Piece of work) [P5.1]
  else dog's conversation runs [P5.1]
    P->>O: asks dog's conversation for a review, as another session (Piece of work) [P5.1]
    alt the piece doesn't run here [P5.1]
      O-->>P: says that no piece of that name runs here (Piece of work) [P5.1]
    else the piece runs here [P5.1]
      O->>R: asks what the piece is given (Piece of work) [P5.2]
      R-->>O: gives the piece's text (Value, Evaluation, Arrangement) [P5.2]
      O->>E: has it review the whole pull request, on the model set for it (Pull request, Value, Evaluation, Arrangement) [P5.2, P2.9]
      E-->>O: gives the review (Review) [P5.2]
      O-->>P: hands it on as it came (Review) [P5.3]
      P->>U: weighs it with the user, as rn weighs each fact (Review) [P1.1]
    end
  end
  U->>P: merges the pull request, once they decide to (Pull request) [P1.3]
```

Strategies:
- The evaluator reviews the pull request whole, and reads what the user settled for it in rn's
  records in the piece's worktree, writing nothing there. [P5.2, P4.1]\
  Intent: the review covers all that the merge brings, and the worktree stays the session's.

#### S5: a CI failure mended

From the failure to its mend:

```mermaid
sequenceDiagram
  participant W as watch
  participant O as orchestrator
  participant R as records
  participant C as CI agent
  participant S as sessions
  participant P as piece's session
  actor U as user
  opt the watch can't reach GitHub [P6.1]
    W->>O: finds that GitHub can't be reached (Pull request) [P6.1]
    O->>U: says that no CI failure is found until GitHub is reached again (CI failure) [P6.1]
  end
  W->>O: finds a new failure of a piece's pull request (CI failure) [P6.1]
  O->>R: asks what the piece is given (Piece of work) [P6.4]
  O->>C: has it mend the failing branch, on the model set for it (CI failure, Value, Evaluation, Arrangement) [S5, P2.9]
  alt the plan expects the failure [P6.3]
    C-->>O: names the words of rn's records that expect it (CI failure) [P6.3]
  else CI's records don't show the cause, or the mend stopped [P6.2]
    C-->>O: gives what the records show and don't, or what stopped it (CI failure) [P6.2]
    O->>P: tells, as another session, of a failure only the user can settle (CI failure) [P6.6]
  else the cause is known [P6.2]
    C->>S: makes the mend's worktree, from the open mend where there is one (Mend) [P6.4]
    C-->>O: gives the mend, its pull request into the piece's branch (Mend) [P6.4]
  end
```

From the mend to its merge:

```mermaid
sequenceDiagram
  participant W as watch
  participant O as orchestrator
  participant C as CI agent
  participant E as evaluator
  participant GH as GitHub
  participant S as sessions
  participant P as piece's session
  alt CI fails on the mend [P6.4]
    W->>O: finds a new failure of the mend's pull request (CI failure) [P6.4]
    O->>C: has it mend the failure in the same mend (CI failure) [P6.4]
  else CI passes on the mend [P6.4]
    W->>O: finds that CI passed on the mend (Mend) [P6.4]
    O->>E: has it review the mend's whole pull request, on the model set for it (Pull request, Value, Evaluation, Arrangement) [P6.4, P2.9]
    E-->>O: gives the review (Review) [P6.4]
    alt the evaluator finds a fault [P6.4]
      O->>C: has it mend each fault in the same mend (Review) [P6.4]
    else the evaluator finds none [P6.5]
      O->>GH: merges the mend into the piece's branch (Mend) [P6.5]
      O->>S: removes the mend's worktree and branch (Mend) [P4.3]
      O->>P: tells, as another session, that the mend reached its branch (Mend) [P6.6]
    end
  end
```

Strategies:
- Where the watch can't reach GitHub, dog tells the user once, and once more when it reaches GitHub
  again. [P6.1]\
  Intent: the user knows that a failure may wait unmended, without a word at each look.

### Deployment

![dog's deployment](images/deployment.svg)

The user installs dog from ccpm's marketplace, which installs rn with it, on a computer that holds
what rn needs. They make a private repository of their own on GitHub, and type `/dog:up` in Claude
Code. At its first start on each computer, dog asks for that repository's name.

Strategies:
- dog keeps the private repository's name, its clone, and what holds for one computer alone in
  dog's data folder. [P2.1, P3.3]\
  Intent: they outlast each conversation and each update, with nothing to set up.\
  Over: a setting of dog's in Claude Code, as dog would do nothing until the user set it.
- Each piece's session and worktree runs in herdr where dog's own conversation runs in herdr.
  Otherwise, the session runs as a background session of Claude Code's. [P4.2, P4.1]\
  Intent: the user talks with each session in the tools they already use, as herdr shows only the
  worktrees that it makes.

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
├── product-vision.md
├── architecture.md
├── images/
└── tests/

<dog's data folder>/                  what dog keeps on each computer, outlasting its updates

<private repository>/                 the user's own, private, on GitHub
├── README.md                         what the repository holds and why, where no one wrote one
├── knowledge.json                    the user's values, and the evaluations and arrangements for every piece
├── work/<owner>/<repository>/        each piece under way, active or inactive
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
| Security testing | Architecture | Quality | During the work | The records script refuses each write that holds a token, a key, or a password. |
| Contract testing | Architecture | Quality | Apart from the work | For each recorded step, each outside program that dog's scripts run gives the same result as its double. |
| Scenario testing | Product | Quality | At stages | The user's E2E run reaches its result with no stop that a fault caused: `/dog:up` brings back a real piece's worktree, rn there starts on the model set for it with the values, evaluations, and arrangements, a review that the user asks for in the piece's session comes back to it, `/dog:dn` stops, `/dog:up` again goes on from where it stopped, and a piece that the user set aside stays at rest over `/dog:dn` and `/dog:up` until they take it up again. |
| Installation testing | Product | Quality | At stages | Once ccpm's marketplace lists dog, it installs with rn by its README's commands in a fresh home. |
| Configuration testing | Product | Quality | During the work | Every case passes on Python 3.9 and on the newest Python, and each case of how a session runs passes with each way of running sessions that dog supports. |
| Conformance and compliance testing | Product | Quality | During the work | Claude Code's strict check of the plugin passes. |
