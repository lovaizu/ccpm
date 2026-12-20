# pair architecture

## User stories

- S1: the user wants to stop their work for now and pick it up later, in a new conversation on any
  of their computers, where each piece of it stood, without telling pair again what they value, or
  how pair handles every piece or any one of them, and with only the pieces they pick going on.
- S2: the user wants several pieces of work going at once from their request to the merge, in the
  tools they already have, whether herdr is among them or not. They give only the purpose and
  their own decisions, and each piece that waits on one of those decisions reaches them at the
  moment it starts to wait.
- S3: the user wants each point judged by the few things they value, as they judge it, without a
  rule for each case piling up.
- S4: the user wants each need that the work turns up kept as an issue, so that none is lost.
- S5: the user wants each failure of CI on their open pull requests mended up to its merge, without
  explaining to anyone how to look into it.

## Solution strategy

### Principles

pair stands in the user's place toward each piece of work and brings the user only what's theirs
to decide, keeping their values, how pair handles every piece and each, and where each piece
stands, in a repository of their own, so that any conversation on any of their computers goes on
where the last one stopped.

pair is built by [the plugin guide](../../.claude/rules/plugin-development.md), and runs each piece
of work through rn by [rn's own principles](../rn/architecture.md#principles). The principles below
are what pair adds. The user decided that pair stands in their place to rn. That decision is the
reason for each departure from the guide or from rn, and each strategy that departs says so.

- P1: only the user's own decisions reach the user
  - P1.1: pair settles a point itself where the piece's purpose and desired state settle it, judged
    by the user's values, and brings the user each other point.
  - P1.2: the user meets one point at a time.
  - P1.3: each point reaches the user in their own terms, with pair's recommendation and its
    grounds.
  - P1.4: each word that rn takes only from its user reaches a piece only once the user has said it
    for that piece.
  - P1.5: each act of pair's own that can't be undone or that others see waits for the user's word.
  - P1.6: the user is asked to try what a piece made, or to let it merge, only once it has been met
    as they would meet it and each fault has gone back to the piece.
- P2: nothing lost between conversations and computers
  - P2.1: the user's values, how pair handles every piece and each, and where each piece stands,
    live in a private repository of the user's own, which outlasts every conversation and every
    computer.
  - P2.2: each change to them is kept on the computer at once, and reaches every other computer
    with the first send that the network lets through.
  - P2.3: pair, started in any conversation, learns from what it kept where each piece stands,
    what it's for, and who settles what in it, by what the user said of every piece and of that
    piece, and asks the user only what that doesn't show.
  - P2.4: a piece runs in one session on one computer at a time.
  - P2.5: a piece moves to another computer only on the user's word, and only once all it made lies
    where every computer reaches it.
  - P2.6: a piece's session whose context runs large starts anew only while it waits at a turn's
    end. It goes on from where it stood, with no other piece held up and nothing asked of the user.
  - P2.7: a piece that runs on no computer starts again only on the user's word, and each piece
    they don't name stays as it stood.
  - P2.8: what the user said of how pair handles every piece holds for each piece, under way or
    started later, as what they said of that piece alone does, and where the two differ, what they
    said of the piece holds for it.
- P3: the user's few values, in their own words
  - P3.1: pair judges each point by the user's few values, and keeps no rule for each case, as such
    rules pile up into the trivial many that no one can use.
  - P3.2: the values change only on the user's word, and are kept only in words they agreed to.
  - P3.3: a wish that holds for one repository, or for any user of pair, lies in that repository's
    or pair's own review, as an issue.
  - P3.4: no secret enters the private repository, whoever writes it.
  - P3.5: how pair handles every piece is kept or changed only on the user's word that it holds
    for every piece, never drawn from how pair handled one piece, and each piece keeps only what
    holds for it alone.
- P4: many pieces at once, none waiting unseen
  - P4.1: each piece answers one request, on a branch, in a worktree, and in a session of its own.
  - P4.2: pair hears, without looking at any piece, of each piece that starts to wait on the user:
    at once while a conversation of pair runs and no point of pair's waits on the user's answer,
    once the user answers while one does, and otherwise at the next start of a conversation.
  - P4.3: a piece that waits on the user holds up only itself.
  - P4.4: pair works with the user the same way whatever they run their sessions in, and needs
    nothing beyond Claude Code.
  - P4.5: pair's conversation holds only the talk and where each piece stands.
  - P4.6: a piece ends at its merge or its cancel, and leaves nothing on the user's computers.
- P5: to rn, pair is the user
  - P5.1: pair gives a piece its request, its answers, and the user's words as its user's own
    input.
  - P5.2: pair makes nothing that a piece's session makes.
  - P5.3: each need that no piece holds becomes an issue in the repository where it lies, in that
    repository's form.
  - P5.4: a need kept as an issue becomes a piece only once the user says to start it.
- P6: each CI failure mended with no help from the user
  - P6.1: pair finds each new failure of CI on an open pull request within minutes, and spends no
    model use while nothing fails.
  - P6.2: pair takes each failure's cause as a fact from CI's own records, and says that a cause
    the records don't show is unknown, never guessing it.
  - P6.3: pair leaves alone each failure that the pull request's plan expects.
  - P6.4: pair makes each mend apart from the work that fails, and the mend reaches that work only
    once pair has checked it.
  - P6.5: pair merges each mend that it has checked and asks the user nothing for it, as the user
    gave their word once for every mend.
  - P6.6: a failure on the pull request of a piece that runs on no computer waits for the user to
    start the piece again.

### Concept model

![pair's concepts](images/concept-model.svg)

- Private repository\
  Holds the user's values, how pair handles every piece and each, and where each piece stands, for
  every computer of the user's and no one else.
- Value\
  One thing that the user values in their work, in their own words, by which pair judges each point.
- Arrangement\
  One sentence on what pair does as it handles pieces of work, as the user settled it: for every
  piece, or for one piece alone, where it holds over one for every piece.
- Piece of work\
  One request run through rn, from its start to its merge or its cancel.
- Session\
  One conversation of Claude Code that runs rn on a piece, with pair as its user.
- Notice\
  A report that pair gets without looking: that a piece's session started or ended a turn or
  cleared its context, or that CI failed anew on an open pull request or passed a mend. From the
  notices, pair learns of each piece that waits on its user, runs large, or was stopped, and of
  each failure to mend and each mend to merge.
- Computer\
  One of the user's computers, where sessions run and the private repository is cloned.
- Issue\
  A request that starts a piece, or a need that the work turned up.
- Repository\
  A repository that pieces change. Its issues and its rules lie in it too.
- CI failure\
  A check of CI that failed on a commit of an open pull request, kept as one thing so that it's
  mended once.
- Mend\
  A change that undoes the CI failures of one failing branch. It's made apart from the work that
  fails, until that work takes it in.

Strategies:

- The private repository is a private GitHub repository of the user's, written on one branch.
  [P2.1]\
  Intent: every computer of the user's reaches the same values and pieces, and no one else does.\
  Over: Claude Code's auto memory, or a folder of pair's on the computer, as no other computer
  reads either; each piece's branch, as it holds no value, and a new conversation would have to
  know every branch first; a branch for each change, as each change is already the user's word, and
  a branch would hide it from the next conversation until a merge.
- The values and the arrangements for every piece lie in one JSON file, `knowledge.json`, as the
  fields `values` and `arrangements`, checked by a schema, and each keep replaces the file whole. A
  `knowledge.json` that an earlier pair wrote holds no arrangements, and reads as one with none.
  [P3.1, P3.2, P3.5, P2.8]\
  Intent: pair reads all that it knows of its user at each start, as it judges each point by all
  the values and handles each piece by all the arrangements for every piece.\
  Over: a file for each lesson with an index, as the lessons piled up a rule for each case, nine on
  one user's first day, most restating one value; a file of the arrangements for every piece apart,
  as it's read and kept with the values, and `knowledge.json` was named to hold more than the
  values; Markdown, as only JSON lets a script check the form.
- A value says what pair judges a point by, and an arrangement what pair does as it handles a
  piece, such as how the user reviews what the piece made. An arrangement holds for every piece only
  once the user says that it does, and pair never draws one from a case. [P3.1, P3.5]\
  Intent: the user says once what holds for every piece, and the values stay the few by which pair
  judges, with no rule for each case among them or beside them.\
  Over: such an arrangement kept as a value, as each act that pair does for every piece would join
  the values, and they would stop being few; pair lifting to every piece an arrangement that it
  meets in several pieces, as the handling of a case would then become a rule for every case,
  which P3.1 keeps out.
- Where a piece's own arrangement says otherwise than one for every piece, the piece's holds for
  it. [P2.8]\
  Intent: the user handles one piece apart and leaves every other as it is.\
  Over: the one for every piece holding, as the user could except one piece only by changing how
  pair handles every piece.
- Where the private repository holds no README.md, pair writes one that says what each file holds
  and why. [P2.1]\
  Intent: the user reads their records on GitHub, which opens the repository on its README.\
  Over: a README written over at each sync, as the sync would write over one the user wrote.
- Each piece has a record of its own, named by its repository and branch, and the record moves
  among the ended once the piece ends. [P2.2, P4.1]\
  Intent: no two writers ever write the same file, a pick-up reads only the pieces under way, and
  the ended stay for the user to look back on.\
  Over: one file of all pieces, as two computers' writes would clash in it.
- Each notice stays on its computer. The piece's record keeps whether the piece waits on its user
  and whether all it made is pushed. It also keeps the piece's arrangements, each a sentence on how
  pair handles the piece that no arrangement for every piece already says, and its progress, a
  sentence or two on how far it got and what comes next. [P4.2, P2.5, P2.3, P3.4, P3.5]\
  Intent: every computer sees what each piece waits on, and any conversation of pair goes on with
  each piece as the last one left it, without the user telling pair again what the piece is for or
  who settles what.\
  Over: the notices kept in the record, as a session's words may hold a secret.
- pair writes the arrangements, for every piece and for each, and a piece's progress in English, in
  its own words of fact, never in words that the user or a session said, and each write passes the
  same check for secrets as the values. [P2.3, P3.4]\
  Intent: the record holds only pair's account of what's settled and where the piece stood, and no
  secret reaches the private repository through it.\
  Over: the user's words kept as they said them, as the user turned that down; a session's own
  words, such as its last reply, as they may hold a secret.

### Components

- orchestrator (prompt)\
  Stands in the user's place toward every piece and every mend, as their one contact, and judges
  by their values.
- evaluator (prompt)\
  Meets, as the user would, what a piece hands over, its pull request whole, and each mend's pull
  request, before the user is asked to try or merge it, or the mend is merged.
- records (script)\
  Holds the private repository: the form of each record, no secret in it, and the same contents on
  every computer.
- sessions (script)\
  Holds the notices that pair's conversation waits on and which of them reach it, and how each
  session and each worktree, a mend's among them, runs on this computer with herdr or with Claude
  Code alone. Through the records script, it records each turn's start and each end that waits.
  Where the records script refuses that record, the sessions script carries the refusal on the
  turn's notice as what stopped the piece.
- notice (hook)\
  Hands the sessions script, on every run, each turn's start and end in a piece's session and each
  clear of its context. Each end comes with whether it waits and how much context the session
  uses.
- guard (hook)\
  Keeps each write into the private repository to the records script.
- CI watch (script)\
  Finds each new CI failure of the open pull requests, and each mend that CI passed, and hands
  only those to the sessions script as notices.
- CI agent (prompt)\
  Mends a failing branch's CI failures from what CI's records show, apart from the work that fails.

Strategies:

- The main conversation is the orchestrator, the user's one partner for every piece. [P1.2]\
  Intent: the user talks with one partner about all their work.\
  Over: the user talking with each session, as they found the sessions' questions hard to follow,
  and had one session, the relay session, relay them all.
- Each piece runs in a session of its own, with pair as its user. This departs from the guide's
  [A plugin that uses another](../../.claude/rules/plugin-development.md#a-plugin-that-uses-another),
  which has the orchestrator follow the other plugin's skill in its own conversation. [P4.1, P4.5,
  P5.1]\
  Intent: pair talks with rn from outside its run, as the user would, and pieces go on at once,
  each with its own context.\
  Over: rn's skill in pair's conversation, as it runs one piece at a time and holds every piece's
  talk.
- The orchestrator weighs each point of a session and puts it to the user in their own terms. This
  departs from the guide's [Messages](../../.claude/rules/plugin-development.md#messages), which puts
  each point to the person as given. The user's answer still reaches the session word for word.
  [P1.1, P1.3]\
  Intent: the one who knows the user and holds the whole decides what's theirs.\
  Over: each point passed on as the session put it, as the user found such points hard to follow.
- pair gives a piece each word that rn takes only from its user, and marks a pull request ready or
  merges it, only on the user's word in pair's conversation. This departs from the guide's
  [The caller approves what is theirs](../../.claude/rules/plugin-development.md#the-caller-approves-what-is-theirs),
  which takes such a point as approved only by the caller's own act, and from rn, whose user marks
  ready and merges themselves. [P1.4, P1.5]\
  Intent: the word stays the user's own while the user talks with one partner.\
  Over: the user giving each such word to each piece, as they would talk with every session again.
- pair gives each word to a session as its user's own input, through the sessions script. [P5.1]\
  Intent: rn takes it as its user's word, by its own steps.\
  Over: a message from pair's conversation, as Claude Code gives a session such a message as one
  from another session, from which rn takes no decision.
- The notice hook makes known each turn's start and end in a piece's session, and the first notice
  kept for pair's conversation wakes it while its talk goes on. This departs from
  [the steering of pair's first development](../../.rn/20261212-pair-plugin/steering.json), which
  had each session tell pair by SendMessage. [P4.2, P4.3]\
  Intent: pair hears of each piece the moment it needs the user, every time, and spends no turn
  looking.\
  Over: an instruction to each session to tell pair, as a long session can lose it to compaction;
  pair looking at each session in turn, as the relay session found a question only when it next
  looked; herdr's state of each session, as only a user with herdr has it.
- The sessions script keeps a notice of a piece's session for pair's conversation only where the
  orchestrator acts on it: a turn's end that waits, and a turn's start or end that carries what
  stopped the piece. While the session restarts, the script keeps each notice of it for the
  restart instead, and the restart hands on to the conversation each notice that carries what
  stopped the piece. [P4.5, P4.2, P2.6]\
  Intent: pair's conversation wakes only for what the orchestrator acts on, as each notice kept for
  it ends the conversation's wait, which wakes the conversation and leaves a line in it. A restart
  still learns when the stop's turn ends and when the clear does.\
  Over: keeping every turn's start and end, as with two pieces under way it woke the conversation
  dozens of times in a few hours, mostly for notices that needed nothing; keeping each notice and
  having the orchestrator pass it over in silence, as Claude Code shows its own line for each ended
  wait, which pair can't remove.
- pair's conversation waits for notices only while no point of its own waits on the user's answer,
  and the notices kept meanwhile wait in pair's data folder for the next wait. [P1.2]\
  Intent: no notice comes between the user's exchanges with pair, as each wake of the conversation
  leaves a line in it, and a talk cut by such lines scrolls the point the user must answer, where
  each piece stands, and what pair said out of sight. The next point meets the user at the break
  that their answer makes.\
  Over: a second conversation that takes the notices apart from the user's, as no fact yet shows a
  point that pair could settle alone held up by the user's pending answer; a pane beside the chat
  that lists what waits, as the conversation already holds the user's one point, and the user asks
  for the rest when they want it.
- At each turn's end, pair takes the session's context from Claude Code's transcript of the
  session, as its last reply records it, and carries it to pair's conversation with the notice of
  that end. [P2.6, P4.2]\
  Intent: pair knows each session's context at the moment it could restart it, with herdr or
  without, and spends no turn looking.\
  Over: the status line that the relay session read every five minutes, as it's the user's own
  setting, shown only on a screen that only herdr lets pair read; the hook's own input, as Claude
  Code gives it the context's size, not its use.
- The sessions script takes a context as large past 300k tokens, the line at which the relay
  session restarted sessions. [P2.6]\
  Intent: the session starts anew at a pause, well before Claude Code compacts it of itself.\
  Over: Claude Code's own compaction, as it comes when the context fills, mid-turn too, and keeps
  only its summary of the talk, while rn's stop and start go on from what rn kept of where the
  piece stood.
- pair takes a turn's end as one that waits only where Claude Code, as it tells the notice hook of
  the end, holds no task of the session's still running and no wake-up of it set. [P2.6, P4.2]\
  Intent: pair restarts a session, or gives it a word, only once no work of the session's own is
  left to wake it.
- The notice hook makes known each clear of a session's context from the new conversation that
  Claude Code starts after it, and finds that conversation as the piece's by the worktree that it
  runs in. The sessions script keeps the new conversation in place of the one cleared. [P2.6,
  P4.4]\
  Intent: rn's start reaches the session only once the clear has ended, and each turn after it is
  known as the same piece's, as the clear gives the session a new ID and transcript.\
  Over: rn's start given right after the clear, as Claude Code holds such a word until the clear
  ends only in a session in a terminal.
- The orchestrator restarts a session whose context runs large through the sessions script, on the
  notice of a turn's end that waits, and the restart runs apart from the call. The sessions script gives rn's stop, clears the session's
  context once that stop's turn has ended, then gives rn's start once the clear is made known,
  before any other word reaches the session. [P2.6, P4.3, P5.1]\
  Intent: the session goes on from where rn kept it, the restart cuts no turn short, each word
  that pair has for it reaches the session that goes on, and pair's talk and the other pieces go
  on meanwhile.\
  Over: a restart at any turn's end, as a turn that ends with work in flight goes on once that
  work ends; the orchestrator giving each of the three words, as it would spend a turn on each and
  could give one mid-turn.
- The sessions script alone holds how sessions run. [P4.4]\
  Intent: pair works the same with herdr and without it, and a change to either touches one part.
- The orchestrator hands each try and each whole read of a pull request to a new evaluator. [P1.6,
  P4.5]\
  Intent: the user meets only what's ready, and pair's conversation keeps room for the talk.\
  Over: the orchestrator trying itself, as the tries would fill its conversation; the piece's own
  session, as it made what it would try.
- The orchestrator starts each CI agent and evaluator with the clone's `knowledge.json`, and so
  with the arrangements for every piece beside the values. It weighs each role's result by the
  piece's own arrangements. [P2.8, P1.1]\
  Intent: each role works in the user's name by what holds for every piece, with nothing of it
  given anew at each start, and what holds for one piece alone stays with the one who handles that
  piece.\
  Over: each role given the piece's own arrangements too, as a CI agent may mend a branch that no
  piece holds, and an evaluator answers only what the user would meet, which the orchestrator then
  weighs.
- The records script alone writes the private repository, one write at a time on a computer. It
  commits each write at once, and sends a write that can't be sent with the next one. [P2.2,
  P2.3]\
  Intent: each record has one writer, its form is checked before it's kept, and a write made
  offline reaches the other computers once it can.\
  Over: a write that fails when it can't be sent, as the change would live only in its
  conversation.
- The records script refuses each write that holds a secret, and the guard refuses each write by
  any other way. [P3.4]\
  Intent: no secret reaches the private repository, as an instruction to use the script is only
  advice.\
  Over: the push protection of GitHub, as it covers a private repository only for an organization that
  pays for it; a secret scanner beside pair, as a plugin installs no packages.
- pair keeps each wish that holds for one repository, or for any user of pair, as an issue of that
  repository or of pair's. [P3.3]\
  Intent: a repository's rules and pair's way of working change by their own review, as any change
  does.
- The CI watch, a script that asks GitHub with no model, finds CI failures. It hands each finding
  to pair's conversation as a notice through the sessions script, which keeps each, as the
  orchestrator acts on each. [P6.1, P4.2]\
  Intent: watching costs the user nothing while nothing fails, and pair's conversation waits on
  one stream of notices, as two waits would split them.\
  Over: the orchestrator or an agent looking, as each look spends the model; GitHub's webhooks, as
  they need a server that GitHub reaches, and the user's computers aren't one.
- pair watches each open pull request on every computer. The pair of the computer that runs a
  failing branch's piece handles that branch's failures. For a branch that no piece holds, the pair
  that first opens a mend's pull request into it handles them, as no pair cuts a mend for a branch
  whose mend's pull request is open on GitHub. A branch whose piece runs on no computer waits for
  the user to start the piece again. [P2.4, P6.1, P6.4, P2.7, P6.6]\
  Intent: every open pull request's failure gets a mend, whoever opened it, and no two computers
  mend one branch. A piece's mend, its check, and the word to its session lie on one computer.\
  Over: each computer watching only the pull requests of the pieces that run there, as a pull
  request that the user or another session opened would never be watched.
- The CI watch looks at each watched pull request every five minutes or so, and widens the interval
  so that what's left of GitHub's rate limit lasts until it resets. [P6.1]\
  Intent: pair finds a failure within minutes, and the watch never takes from the user's other use of
  GitHub.\
  Over: a fixed interval, as every call made with the user's GitHub account, by rn's sessions too,
  shares the one limit.
- A failure is new when its check failed on a commit that the CI watch hasn't met failing. [P6.1]\
  Intent: a failure wakes the CI agent once in a conversation, and fails anew only after a push.
- The CI agent is started for one failure, with its role in its agent's definition. [S5]\
  Intent: it runs without anyone explaining it each time, as the user asked.\
  Over: a prompt written for each failure, as the relay session did, as the user had to explain each.
- The CI agent and the evaluator each run as a background session of Claude Code's, started by the
  sessions script with the role's agent, and the end of the role's turn that has no work of its
  own in flight reaches pair's conversation as a notice. The restart of a piece's session runs
  apart from the call that starts it, and what stops it comes as a notice. This departs from the
  plugin guide's roles as subagents. [P1.2]\
  Intent: no role's end, and none of its waits on its own work, comes between the user's exchanges
  with pair, as all that pair hears of its work comes by the one wait for notices.\
  Over: subagents of pair's conversation, as Claude Code wakes the conversation at each subagent's
  end and at each of its waits on its own work, which with four CI agents woke it about 15 times in
  one afternoon, each leaving a line; a restart run in the background of the conversation, as its
  end woke the conversation too.
- The CI agent takes each cause from CI's records of the failing run and from the failing branch,
  with the words that show it. [P6.2]\
  Intent: pair acts on the cause as checked, and a mend undoes what failed, not what might have.
- The orchestrator brings the user a cause that the records don't show, with what the records do
  show. [P6.2, P1.1]\
  Intent: a failure that no fact explains reaches the one who decides what to do with it.
- pair reads what the failing pull request's plan expects from rn's records on its branch. [P6.3]\
  Intent: a failure that the work waits for, such as one that another pull request's merge clears,
  costs no mend.
- The CI agent makes each mend in a worktree of its own, with a branch cut from the failing branch
  and a pull request into it. This departs from rn's pull request into main. It holds to P5.2, as
  the user gave each mend to pair, and the piece's session makes none. [P6.4, P6.5, P5.2]\
  Intent: the mend reaches the work only by a merge that pair checked, and main's ruleset, which
  asks for an approving review, doesn't apply to it.\
  Over: the session that drives the failing pull request, as the user had the mend made apart; a
  commit on the failing branch, as it would clash with the session's own; a pull request into
  main, as it would wait on the user's approving review, and reach the failing branch only after
  main.
- One mend at a time mends a failing branch. A new failure of a branch whose mend is open, a
  failure of the mend's own pull request, and each fault that the evaluator finds in the mend each
  go to a new CI agent, which goes on with that mend's branch. [P6.4, P1.6]\
  Intent: whatever comes before the merge goes on in the one mend, and no mend is cut into another.\
  Over: a mend for each failure, as two mends of one branch would clash, and a mend of a mend
  would reach the failing branch only through two merges.
- pair knows a mend's pull request as one into another open pull request's branch, and hands it to
  the evaluator once the CI watch finds that CI passed on it. [P6.4]\
  Intent: pair checks only a mend that passes, and learns of the pass without looking.
- A new evaluator reads each mend's pull request whole, and the orchestrator merges it once the
  evaluator passes it, with no word asked of the user. This departs from pair's merge only on the
  user's word, as the user gave that word once for every mend. [P6.5, P1.6]\
  Intent: pair asks the user nothing for a mend, and a mend reaches the work only once met by one
  who didn't make it.\
  Over: the CI agent merging its own, as it made what it would check.
- pair tells the session of the failing branch, through the sessions script as its user's input,
  that pair merged the mend, so that the session takes it in. [P6.4, P5.1]\
  Intent: the session goes on from the mended branch, and its next push carries the mend.

### Sequences

Strategies:

- `/pair:dn` stops each session by rn's own stop and removes its worktree. A conversation that ends
  without it leaves each session running, and keeps its notices for the next conversation. [S1,
  P4.2]\
  Intent: every piece lies on GitHub whole for a pick-up anywhere, and closing a window costs no
  piece its run.
- The orchestrator rewrites a piece's arrangements each time pair and the user settle or change
  one, the user's correction of how pair handled the piece among them, and leaves out each that an
  arrangement for every piece already says. It rewrites the piece's progress at each turn's end of
  the piece's session that reaches pair's conversation, and at `/pair:dn` from the last turn of the
  session's stop. [P2.2, P2.3, P3.5]\
  Intent: the record shows how pair handles the piece and where it stood at the last moment that
  pair knew of it, as a conversation can end without `/pair:dn`, and a piece stopped while it's
  being made keeps no progress of an earlier wait.
- pair starts a piece that runs on no computer again only on the user's word, and until then tells
  the user where it stood, with each CI failure of its pull request. pair mends such a failure only
  once the user says to start the piece again. [P2.7, P6.6, S1]\
  Intent: the user picks the pieces that go on, no piece moves without their word, and no failure
  goes untold.\
  Over: every stopped piece going on at the next start, as pair then started pieces that the user
  never asked for; a stopped piece's failure mended as any other, as the mend would move the piece
  without the user's word.
- pair runs in one conversation on a computer at a time. [P2.4, P1.2]\
  Intent: each notice reaches one conversation, and no two start a session for the same piece.\
  Over: the notices shared among conversations, as the user would talk with two partners about the
  same pieces.
- The records script sends to GitHub at once each record that a piece runs on a computer, and each
  turn's start in a piece's session. It refuses the write when GitHub's record says that another
  computer took the piece, or when GitHub can't be reached. This departs from the records script's
  rule that a write that can't be sent goes with the next one. [P2.4, P2.5]\
  Intent: when a move and a word on the computer that the piece left come at once, one session
  alone goes on with the piece.\
  Over: the moving computer telling the first to stop, as the first may be off, and the move would
  wait on it.
- A piece moves only while its record says that it waits on its user with all it made pushed. The
  conversation of pair on the computer that the piece left stops the session there, or the next
  conversation of pair to start there does. [P2.5, P4.6]\
  Intent: the piece goes on from all it made, and the move needs nothing done on the computer that
  the user is away from.
- pair leaves each need that a piece holds to that piece, which opens its issue at its end, as
  [rn's P2.2](../rn/architecture.md#principles) has it. [P5.2, P5.3]\
  Intent: each need gets one issue, opened by the one that holds it.\
  Over: pair opening an issue for each need that a session names, as rn would open a second one.
- At each start, the records script's sync prints the arrangements for every piece with the
  values, and the orchestrator handles each piece by them and by the piece's own from its first act
  on it. [P2.3, P2.8]\
  Intent: no conversation acts on a piece before it knows how pair handles every piece, and the
  user says none of it again.\
  Over: the orchestrator reading `knowledge.json` itself when it needs it, as a start could act on
  a piece before it read it.
- pair keeps the arrangements for every piece anew once the user says that an arrangement holds for
  every piece, or that one of them changed or no longer holds, a correction of one piece among
  them only where the user says so. It puts the whole list to the user as it would keep it, and
  keeps it once they agree, as for the values. [P3.5, P3.2]\
  Intent: the user says once how pair handles every piece, in words they read, and how pair
  handled one piece never becomes how it handles every piece.\
  Over: an arrangement for every piece kept without the user reading it, as pair would then handle
  every piece in the user's name by words they never saw.
- Once pair keeps an arrangement for every piece, it takes that arrangement out of the arrangements
  of each piece that runs on this computer and of each piece that runs on no computer, as this
  computer may write their records. A piece that runs on another computer drops it at that
  computer's next rewrite of its arrangements. [P3.5, P2.4]\
  Intent: each piece holds only what holds for it alone, as the user asked, while each record keeps
  the one writer of the computer that runs its piece.\
  Over: each piece keeping the arrangement too, as a change to the one for every piece would leave
  the old words in each piece, where they would hold over it; every record rewritten from this
  computer, as two computers would then write one piece's record at once.
- pair asks the user for their values where the private repository holds none, and draws none from
  elsewhere. [P3.2]\
  Intent: pair judges in the user's name only by what they said.\
  Over: bringing in Claude Code's notes, as each note holds a case, and the notes piled up into the
  trivial many.
- The CI watch runs while a conversation of pair runs, and keeps what it met for that conversation
  alone, so that its first look at each start meets each failure that stands. [S1, P6.1]\
  Intent: pair takes up at its next start each failure that came while it was stopped, and each
  mend that a stop cut short, in that mend.\
  Over: what the watch met kept in pair's data folder, as a failure kept as met wakes no one after a
  stop, and the failing pull request stays broken until the user explains it.
- The sessions script makes and keeps a mend's worktree, as it does a session's, and removes it
  with its branch at the mend's merge. [P4.6, P4.4]\
  Intent: a mend leaves nothing on the user's computers.

### Deployment

![pair's deployment](images/deployment.svg)

The user installs pair from ccpm's marketplace, which installs rn with it, and types `/pair:up` in
Claude Code. At its first start on a computer, pair asks the user for the name of their private
repository.

Strategies:

- pair keeps the private repository's name, which it asks of the user at its first start on a
  computer, in pair's data folder there, and the records script reads it at each start. [P2.1,
  P2.3]\
  Intent: the user starts pair with nothing to set, names their private repository once on each
  computer in the talk where pair starts, and changes it by telling pair.\
  Over: a setting of pair's in Claude Code, as pair would do nothing until the user learned how to
  set it; a name built into pair, as pair works the same for anyone.
- pair keeps the clone of the private repository, and what holds for one computer alone, in pair's
  data folder. [P2.1, P4.2, P2.3]\
  Intent: both outlast each conversation and each update, with nothing to set up, and what holds
  for one computer stays out of the private repository.\
  Over: a folder that the user picks, as it's one more thing to keep on each computer.
- Each session and worktree runs in herdr where the user has it. Where they don't, a session runs
  as a background session of Claude Code, in a worktree that the sessions script makes. [P4.4,
  P4.1]\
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
    ├── ci-agent.md
    ├── schemas/
    └── scripts/

dev/pair/                             what only pair's developers use

<pair's data folder>/                 what pair keeps on each computer, outlasting its updates

<private repository>/                 the user's own, private, on GitHub
├── README.md                         what the repository holds and why, where the user made none
├── knowledge.json                    the user's values, and how pair handles every piece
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
| Data compatibility testing | Parts | Quality | During the work | pair reads, without loss, each piece's record and each `knowledge.json` that each earlier version of pair wrote, and leaves the lessons of an earlier pair as they were. |
| Security testing | Architecture | Quality | During the work | Each write into the private repository other than by the records script, and each that holds a token, a key, or a password, is refused. |
| Contract testing | Architecture | Quality | Apart from the work | For each recorded step, each outside program that pair's scripts run gives the same result as its double, and each session's transcript of Claude Code holds the context's use where its double does. |
| Scenario testing | Product | Quality | At stages | The user's E2E run reaches its result with no stop that a fault caused: several pieces at once from request to merge, with points settled or brought to the user, the user's values asked for and kept, a need kept as an issue, a new CI failure of an open pull request mended and merged with nothing asked of the user, a piece's session whose context ran large started anew at a pause and gone on from where it stood, the work stopped and picked up on another computer, each piece going on from its arrangements and progress, and only once the user names it, and an arrangement for every piece said once, dropped from each piece's own, and each piece handled by it after a pick-up. |
| Installation testing | Product | Quality | At stages | Once ccpm's marketplace lists pair, it installs with rn by its README's commands in a fresh home. |
| Configuration testing | Product | Quality | During the work | Every case passes on Python 3.9 and on the newest Python, and each case of how a session runs passes with each way of running sessions that pair supports. |
| Conformance and compliance testing | Product | Quality | During the work | Claude Code's strict check of the plugin passes. |
| Migration testing | Product | Quality | At stages | A private repository that an earlier pair wrote keeps its lessons and records as they were, and pair asks for the user's values once, keeps its first arrangement for every piece beside them, and goes on with each piece. |
