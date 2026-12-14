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
- S6: the user wants each failure of CI on their open pull requests mended up to its merge, without
  explaining to anyone how to look into it.

## Solution strategy

### Principles

pair stands in the user's place toward each piece of work and brings the user only what's theirs
to decide, keeping what they taught it and where each piece stands in a repository of their own, so
that any conversation on any of their computers goes on where the last one stopped.

pair is built by [the plugin guide](../../.claude/rules/plugin-development.md), and runs each piece
of work through rn by [rn's own principles](../rn/architecture.md#principles). The principles below
are what pair adds. The user decided that pair stands in their place to rn. That decision is the
reason for each departure from the guide or from rn, and each strategy that departs says so.

- P1: only the user's own decisions reach the user
  - P1.1: pair settles a point itself where the user's words, their lessons, the issue, or the
    repository's rules give its answer, and brings the user each other point.
  - P1.2: the user meets one point at a time.
  - P1.3: each point reaches the user in their own terms, with pair's recommendation and its
    grounds.
  - P1.4: each word that rn takes only from its user reaches a piece only once the user has said it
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
  - P2.6: a piece's session whose context runs large starts anew only while it waits at a turn's
    end. It goes on from where it stood, with no other piece held up and nothing asked of the user.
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
  - P4.2: pair hears, without looking at any piece, of each piece that starts to wait on the user:
    at once while a conversation of pair runs, and otherwise at the next start of one.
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
- P6: each CI failure mended without the user
  - P6.1: pair finds each new failure of CI on an open pull request within minutes, and spends no
    model use while nothing fails.
  - P6.2: pair takes each failure's cause as a fact from CI's own records, and says that a cause
    the records don't show is unknown, never guessing it.
  - P6.3: pair leaves alone each failure that the pull request's plan expects.
  - P6.4: pair makes each mend apart from the work that fails, and the mend reaches that work only
    once pair has checked it.
  - P6.5: pair merges each mend that it has checked and asks the user nothing for it, as the user
    gave their word once for every mend.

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
  A report that pair gets without looking: that a piece's session started or ended a turn or
  cleared its context, that CI failed anew on an open pull request or passed a mend, or that a role
  that pair started ended with its result. From the notices, pair learns of each piece that waits
  on its user, runs large, or was stopped, of each failure to mend and each mend to merge, and of
  each role's result that it acts on.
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
  Intent: every computer of the user's reaches the same lessons and pieces, and no one else does.\
  Over: Claude Code's auto memory, or a folder of pair's on the computer, as no other computer
  reads either; each piece's branch, as it holds no lesson, and a new conversation would have to
  know every branch first; a branch for each change, as each change is already the user's word, and
  a branch would hide it from the next conversation until a merge.
- Each lesson is a file of its own, with the case that taught it and why. An index that each
  conversation reads first lists the lessons, as Claude Code's auto memory lists its notes. [P3.2,
  P3.5]\
  Intent: a conversation reads a lesson whole only when its case comes, and the notes come in as
  they are.\
  Over: one file of all lessons, as each conversation would read them all; JSON, as the user reads
  and agrees to a lesson word for word.
- pair makes the index anew from the lessons at each write, and each time it takes in another
  computer's changes. [P2.2]\
  Intent: two computers that each keep a lesson at once never clash.\
  Over: an index that each write adds a line to, as two such writes clash.
- The index is named README.md. Where the private repository holds no README.md, pair writes one
  that says what each folder holds and why. [P2.1]\
  Intent: the user reads their records on GitHub, which opens a folder on its README.\
  Over: index.md, as GitHub shows a folder's README alone; a README written over at each sync, as
  the sync would write over one the user wrote.
- Each piece has a record of its own, named by its repository and branch, and the record moves
  among the ended once the piece ends. [P2.2, P4.1]\
  Intent: no two writers ever write the same file, a pick-up reads only the pieces under way, and
  the ended stay for the user to look back on.\
  Over: one file of all pieces, as two computers' writes would clash in it.
- Each notice stays on its computer. The piece's record keeps only whether the piece waits on its
  user and whether all it made is pushed. [P4.2, P2.5, P3.4]\
  Intent: every computer sees what each piece waits on, and a session's words, which may hold a
  secret, never enter the private repository.

### Components

- orchestrator (prompt)\
  Stands in the user's place toward every piece and every mend, as their one contact, and keeps
  what they teach.
- evaluator (prompt)\
  Meets, as the user would, what a piece hands over, its pull request whole, and each mend's pull
  request, before the user is asked to try or merge it, or the mend is merged.
- records (script)\
  Holds the private repository: the form of each record, no secret in it, and the same contents on
  every computer.
- sessions (script)\
  Holds the notices that pair's conversation waits on and which of them reach it, how each session
  and each worktree, a mend's among them, runs on this computer with herdr or with Claude Code
  alone, and how each role that pair starts runs apart from pair's conversation. Through the
  records script, it records each turn's start and each end that waits.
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
  notice of a turn's end that waits. The sessions script gives rn's stop, clears the session's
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
- pair keeps each lesson that holds for one repository, or for any user of pair, as an issue of
  that repository or of pair's. [P3.3]\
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
  whose mend's pull request is open on GitHub. [P2.4, P6.1, P6.4]\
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
- The CI agent and the evaluator each run for one job as a run of Claude Code of their own,
  `claude -p --agent pair:<role>`, with the role in its agent's definition, and with what the
  sessions script gives a piece's session beyond each way's options, such as `--plugin-dir` where
  pair's conversation loads pair from a folder. The orchestrator starts each by the sessions
  script's `role start`, which starts the run in a process apart from the call and returns at once,
  and that process waits for the run's end. [S6, P4.5]\
  Intent: a role runs without anyone explaining it each time, as the user asked, and a role that
  waits on its own long checks wakes no one, as only its run's end reaches pair. The run loads
  pair as pair's conversation does, so that it finds the role's agent, and its notice hook reads
  the data folder that holds the run's session ID.\
  Over: a background subagent of pair's conversation, as on Claude Code 2.1.346 one that ends its
  turn while its own background command runs wakes the conversation with an interim result, which
  no setting or hook stops; the orchestrator running the role's run as its own background command,
  as each end of such a command wakes the conversation, for a result that needs nothing too; a
  background session, `claude --bg`, as pair would learn of its end only from its turns' ends, and
  would stop and remove each; a prompt written for each failure, as the relay session did, as the
  user had to explain each.\
  This rests on `claude --help` of Claude Code 2.1.346, which lists `--agent`, and on its
  documentation of headless runs, which says that a run of `-p` stays open for its background work.
  No run of pair has checked that `claude -p --agent` takes an agent of an installed plugin by its
  `pair:<role>` name.
- A role has one run at a time on a branch: the CI agent on the failing branch that its mend goes
  into, and the evaluator on the branch of what it meets. A start of a role whose run on that
  branch is still under way waits for that run's end, and the starts that wait run in turn, in the
  order they came. [P6.4, P4.5]\
  Intent: a new failure of a branch whose CI agent still mends it, as when the piece's session
  pushes meanwhile, goes on in the one mend once that agent has pushed, and the orchestrator starts
  each role as its notice comes, with no run to keep track of, as a `mended` result leaves it no
  end to learn of. A run that waited finds the mend under way by its branch, which takes its name
  from the failing branch, as `mend make` refuses a second worktree of it, though its start, which
  the orchestrator wrote before the run under way made that mend, names none.\
  Over: `role start` refusing the second start, as the orchestrator would hear of no end to start
  it again after; two runs at once, as they would clash in the one mend; a later start taking the
  place of one that waits, as the start of a new failure of the branch would then drop a start that
  carries the evaluator's faults in a mend, and no run would mend those faults.
- Once a role's run ends, the sessions script keeps a notice of its result only where the
  orchestrator acts on it: each result of the evaluator, and the CI agent's `unknown` and
  `stopped`. A result of `mended` or `expected` keeps nothing. [P4.5, P4.2, P6.3]\
  Intent: a mend that waits for CI, and a failure that the work expects, leave nothing in the
  conversation, as the CI watch's next notice of the mend is what pair acts on, while each result
  that needs pair wakes it once, from the one stream of notices that it waits on.\
  Over: each result kept, with the orchestrator passing over in silence those that need nothing,
  as Claude Code shows its own line for each wait that a notice ends.
- The sessions script names the file of the role's result in the role's start, and takes the result
  from that file alone, in the form that the role's schema gives. A run that ends with no result in
  that form keeps a notice of what stopped it, with what Claude Code said. [P4.2, P6.2]\
  Intent: pair acts on a result only once the role has written it whole, and hears of each run that
  ended without one, as a run that ended unheard would leave its failure or its hand-over unmet.\
  Over: the run's last reply, as the script checks only a file against its schema.
- The sessions script runs each role where its job lies, the CI agent in the user's checkout of the
  repository and the evaluator in the worktree of what it meets, with the user's settings, in the
  permission mode that a piece's session starts in there: the mode that a settings file sets, and
  auto mode where none sets one. It gives the run a session ID that it picks and keeps with the
  run. The notice hook leaves each turn of a session whose ID a role's run keeps, before it
  records the turn on GitHub or keeps a notice of it. [P4.5, P4.2, P1.5]\
  Intent: the role works under the repository's own rules, which Claude Code loads by the folder
  that a session runs in, and its turns, in a piece's worktree too, never pass for the piece's, in
  the piece's record or in pair's conversation, though the hook finds a piece's session by the
  folder that a turn runs in. It runs git, gh, and the repository's checks wherever a piece's
  session would, with no one asked, as a run of `-p` has no one to ask and denies each call that
  would ask. A call that its mode still
  denies ends the run with what stopped it, the CI agent's `stopped` or the evaluator's `untried`,
  which the orchestrator brings to the user as a rule they may add to their own settings, as a
  permission rule is theirs alone.\
  Over: a folder of pair's own for the run, as the role would work without the repository's rules;
  the agent's name in the hook's input, as no record of Claude Code's shows it there; the Manual
  mode that Claude Code starts a run of `-p` in where nothing sets a mode, as Claude Code would deny
  the role each push and each check that the user's rules don't list, and the role would wake the
  user for each; tools that pair allows by `--allowedTools`, as the checks differ by repository,
  and pair would widen what the user allowed; `--dangerously-skip-permissions`, as it passes over
  the user's own rules too.\
  This rests on Claude Code's documentation of permission modes, which says that a session started
  in a terminal starts in auto mode where no settings file sets `permissions.defaultMode`, and a
  run of `-p` in Manual mode, and that in a run of `-p` with no one to answer, auto mode denies
  each call that it would put to the user. No run of pair has checked that a session of `claude
  --bg` starts in the mode that one in a terminal does, or which of git, gh, and the checks auto
  mode lets a role's run do.
- The sessions script lets a role's run wait up to an hour for its own background work: by
  `CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS` for the run's wait after its last turn, and by
  `BASH_DEFAULT_TIMEOUT_MS` for each background command's time limit. [P4.5]\
  Intent: a role's own checks, which can take as long as a CI job's 6 to 12 minutes, end within its
  run, past the 10 minutes that Claude Code gives each of the two by default in a run of `-p`. A
  run that the hour cuts short ends with no result, which reaches pair as what stopped it.\
  Over: the role giving a `timeout` with each background command, as a command that lacks one stops
  at 10 minutes.\
  This rests on Claude Code's documentation of headless runs, which says that a run of `-p` stops
  waiting for its background work after 10 minutes idle unless
  `CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS` gives another time, and of the Bash tool, which says that
  in a run of `-p` a background command stops after 10 minutes unless `BASH_DEFAULT_TIMEOUT_MS`
  gives a longer one. No run of pair has checked a wait past 10 minutes.
- The sessions script keeps each decision of a role's run in one module: `role`, how Claude Code
  runs a role apart from pair's conversation, one at a time on a branch, where its result lies, and
  which session IDs are its runs'; `mode`, which permission mode a piece's session starts in for a
  folder, from the user's settings and the folder's project and local settings; `notice`, which
  notices reach pair's conversation, a role's result among them; and `stop`, how pair's stop takes
  all that runs on this computer to its end at once. `command` holds what Claude Code takes beyond
  each way's options to load pair as pair's conversation loaded it, and gives the same to a piece's
  session and to a role's run. Its `notice keep` first asks `role` whether a role's run keeps the
  hook's session ID, and ends there for such a turn, with nothing recorded and nothing kept, as
  `register` would find a piece's session by the turn's folder. `command` takes `role start
  <ci-agent|evaluator> <owner>/<repository> <branch> <folder>`, with the role's start on stdin, and
  refuses a role that pair lacks, an empty start, and a folder that isn't there. It prints one JSON
  object with the `role`, `repository`, and `branch` that its start named, and `run`: `started`
  where the run starts, or `queued` where it waits for that role's run on that branch. A role's
  notice holds the `role`, `repository`, and `branch` that its start named, with its `result` whole,
  or `trouble` in its place. `computer stop` takes nothing and answers within 9 minutes. It prints
  one JSON object a line: for each piece that the stop ended, its `repository` and `branch`, with
  `trouble` where the piece runs on; for each role's run that it ended, its `role`, `repository`,
  `branch`, and `queued`, the number of starts that waited on the run and won't run; and, where
  sessions still stop as it answers, a last line whose `stopping` lists each by `repository` and
  `branch`. [P4.4]\
  Intent: a change to how Claude Code runs a role touches `role` alone, a change to how Claude Code
  picks a session's mode touches `mode` alone, a change to what pair acts on touches `notice` alone,
  and a change to how Claude Code loads pair touches `command` alone and reaches a piece's session
  and a role's run alike. `mode` gives `--permission-mode auto` only where no file it reads sets a
  mode, and leaves the order among the files to Claude Code. It takes a file that isn't JSON as
  setting none, as a run of `-p` passes over a settings file that fails its check.\
  Over: `mode` reading the managed settings too, as their place differs by system and server-managed
  settings have no file. An organization's `disableAutoMode` still starts the run in Manual mode.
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
- At `/pair:dn`, the orchestrator ends the CI watch and the wait for notices, then runs the sessions
  script's `computer stop` in the foreground of the turn that `/pair:dn` started, and runs it again
  in that turn while its last line says that sessions still stop. The first `computer stop` starts
  the stop in a process apart from the call, which gives each session of this computer rn's stop at
  once, and holds the session's notices from pair's conversation, as a restart does. Once a
  session's turn ends waiting with all it made pushed, that process stops the session, removes its
  worktree, and records that its piece runs on no computer. Each `computer stop` prints what the
  stop has done since the last, and answers once each session has stopped or the process has found
  what keeps it running, or after 9 minutes. [S1, P4.5, P2.5]\
  Intent: the stop leaves one message in the conversation, at the end of the turn of `/pair:dn`,
  however many sessions stop and however long rn's stop takes in each, and the sessions stop at
  once, so that the stop takes as long as the slowest of them. Each call ends within the 10
  minutes that the orchestrator gives it, the most that Claude Code lets a command run in the
  foreground by default, so that no call moves to the background, whose end would wake the
  conversation once more after that turn. A stop whose process ended with lines that no call
  printed, as when the conversation closed meanwhile, leaves them to no one: the next stop reports
  anew on each session left, as each piece that the first stopped is recorded as run on no
  computer.\
  Over: one call that waits for all the sessions, as a stop past 10 minutes would move to the
  background; the orchestrator giving each session rn's stop and stopping it on the notice of that
  turn's end, as each such notice woke the conversation; `computer stop` run as a background
  command, as its end would wake the conversation once more after the turn of `/pair:dn`; the stop
  within each call's own process, as the call's end would let go of the sessions' notices that it
  holds.\
  This rests on Claude Code's documentation of the Bash tool, which says that a foreground command
  moves to the background at its timeout, which a conversation may set up to
  `BASH_MAX_TIMEOUT_MS`, 10 minutes by default. It rests too on Claude Code waking pair's
  conversation for no end of the two background commands that the orchestrator stops itself at
  `/pair:dn`, `notice wait` and `ci pulls watch`, which no run has checked.
- At `/pair:dn`, the sessions script ends each role's run, and each start that waits on it, and
  keeps no notice of them. [S1, P6.1]\
  Intent: nothing goes on in the user's name once they stopped pair. The next start's CI watch
  meets each failure that stands and each mend that CI passed, and each piece's session says anew
  at rn's start what it hands over, so that each role's job comes again.\
  Over: each run left to its end, as its result would wake a later conversation about work that the
  user stopped.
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
- pair reads Claude Code's notes where Claude Code keeps them, and leaves them there. [P3.5]\
  Intent: the notes come in as the user agreed to them, and the user decides apart whether Claude
  Code keeps loading them.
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
├── knowledge/                        the lessons, with their index as README.md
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
| Contract testing | Architecture | Quality | Apart from the work | For each recorded step, each outside program that pair's scripts run gives the same result as its double, and each session's transcript of Claude Code holds the context's use where its double does. |
| Scenario testing | Product | Quality | At stages | The user's E2E run reaches its result with no stop that a fault caused: several pieces at once from request to merge, with points settled or brought to the user, a lesson kept, a need kept as an issue, earlier notes brought in, a new CI failure of an open pull request mended and merged with nothing asked of the user, a piece's session whose context ran large started anew at a pause and gone on from where it stood, and the work stopped and picked up on another computer. |
| Installation testing | Product | Quality | At stages | Once ccpm's marketplace lists pair, it installs with rn by its README's commands in a fresh home. |
| Configuration testing | Product | Quality | During the work | Every case passes on Python 3.9 and on the newest Python, and each case of how a session runs passes with each way of running sessions that pair supports. |
| Conformance and compliance testing | Product | Quality | During the work | Claude Code's strict check of the plugin passes. |
| Migration testing | Product | Quality | At stages | Each note of the relay session that the user keeps as a lesson is in the private repository whole, and the notes stay where they were, as the move copies them, so nothing needs moving back. |

Strategies:

- The unit cases of a role's run start it by `role start` with the double of `claude`, which for a
  run of `-p` writes the result that the case gives to the file that the start names, as the role
  would, and take what reaches pair's conversation by `notice wait`. They show: the run of each role
  by its agent, in the folder given, with the session ID that the run keeps, and `role start`
  printing `started` before the run ends; the run given `--plugin-dir` with pair's folder where
  pair's data folder is that of pair loaded from a folder, as a piece's session gets it, and
  neither of them given it otherwise; the run's environment holding
  `CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS` and `BASH_DEFAULT_TIMEOUT_MS` at an hour, 3,600,000;
  `--permission-mode auto` given where no settings file that `mode` reads sets
  `permissions.defaultMode`, and where the one that sets it isn't JSON, and no `--permission-mode`
  where the user's, the project's, or the local settings set it; a start of a role whose run on
  that branch is under way printing `queued`, and run once that run ends, with each start after it
  run in turn in the order they came; a start of the other role on that branch, and of that role on
  another branch, printing `started` while that run goes on; a notice of each result of the
  evaluator, and of the CI agent's `unknown` and `stopped`, holding the result whole; no notice of
  `mended` or of `expected`; a notice of what stopped a run that ended with no result, with one
  whose result breaks its schema; each refusal of `role start`; and a turn's start and end of a
  role's run in a piece's worktree, by the session ID that the run keeps, recording nothing through
  the records script and keeping no notice, while a turn of the piece's own session there records
  and keeps its notice. [P4.5, P4.2, P6.4]\
  Intent: the cases show that each result wakes pair's conversation where the orchestrator acts on
  it, and nowhere else, that a role's own checks get their hour, as a build that leaves Claude
  Code's 10 minutes fails no other case, and that one run at a time mends a branch.
- The unit cases of `computer stop` show: rn's stop given to each session before any turn of them
  ends; each session stopped once its turn ends waiting with all it made pushed, its worktree
  removed and its piece recorded as run on no computer; a turn's end with work in flight waited
  past; no notice of a stopping session reaching `notice wait`; a session with work not pushed, and
  a turn that another computer refused, each left running with its `trouble`; each role's run ended
  with no notice, with the number of its starts that waited; and nothing to stop answered at once.
  On a faked clock, they show too: a stop still under way at 9 minutes answered then, with a last
  line whose `stopping` names each session still stopping, and one that ends just short of it
  answered at its end with no such line; a call after it giving no session rn's stop again, and
  printing only what stopped since, while no notice of a stopping session reaches `notice wait`
  between the calls; and a stop after one whose process ended with lines unprinted reporting only
  the sessions left. [S1, P4.5, P2.5]\
  Intent: the cases show that the stop leaves each piece whole on GitHub, and that each call
  answers within the Bash tool's 10 minutes, so that the turn of `/pair:dn` ends once.
- The double of `claude -p` has no record to give its results from, as the user had no run of
  Claude Code made for this change. The next contract testing records a run, and the words of one
  that can't start. [P4.4]\
  Intent: until then, each case rests only on two things that pair reads of a run: the file of its
  result and its end. The words of a run that can't start are the double's own until the record
  replaces them.
- The orchestrator of the run that makes a change checks the prompts of pair's orchestrator, the
  CI agent, and the evaluator by tracing them through scenes of ordinary use. For each scene, it
  follows how each role reads each sentence and acts on it, and tells the user what the scene
  comes to: a CI agent waiting on its own checks; a new failure of a branch whose CI agent still
  mends it; a call of a role's that its permission mode denies; a mend waiting for CI; a CI failure
  whose cause CI's records don't show; an evaluator's result on a hand-over and on a mend; and
  `/pair:dn` with sessions and a role's run under way, past 9 minutes. The user meets the change in
  ordinary use after its release. [P4.5, P1.6]\
  Intent: the user learns how the roles read the prompts, with no run of Claude Code that they
  haven't asked for.
