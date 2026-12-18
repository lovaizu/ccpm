# pair architecture

## User stories

- S1: the user wants to stop their work for now and pick it up later, in a new conversation on any
  of their computers, where each piece of it stood, without telling pair again what they value or
  how each piece is handled, and with only the pieces they pick going on.
- S2: the user wants several pieces of work going at once from their request to the merge, in the
  tools they already have, whether herdr is among them or not. They give only the purpose and
  their own decisions, and each piece that waits on one of those decisions reaches them one at a
  time, with no line of pair's other work between, and they see how each piece goes at a glance,
  apart from the talk.
- S3: the user wants each point judged by the few things they value, as they judge it, without a
  rule for each case piling up.
- S4: the user wants each need that the work turns up kept as an issue, so that none is lost.
- S5: the user wants each failure of CI on their open pull requests mended up to its merge, without
  explaining to anyone how to look into it.

## Solution strategy

### Principles

pair stands in the user's place toward each piece of work and brings the user only what's theirs
to decide, keeping their values, and where each piece stands and how pair handles it, in a
repository of their own, so that any conversation on any of their computers goes on where the last
one stopped.

pair is built by [the plugin guide](../../.claude/rules/plugin-development.md), and runs each piece
of work through rn by [rn's own principles](../rn/architecture.md#principles). The principles below
are what pair adds. The user decided that pair stands in their place to rn. That decision is the
reason for each departure from the guide or from rn, and each strategy that departs says so.

- P1: only the user's own decisions reach the user
  - P1.1: pair settles a point itself where the piece's purpose and desired state settle it, judged
    by the user's values, and brings the user each other point.
  - P1.2: the user meets one point at a time, and the next only once they answer it.
  - P1.3: each point reaches the user in their own terms, with pair's recommendation and its
    grounds.
  - P1.4: each word that rn takes only from its user reaches a piece only once the user has said it
    for that piece.
  - P1.5: each act of pair's own that can't be undone or that others see waits for the user's word.
  - P1.6: the user is asked to try what a piece made, or to let it merge, only once it has been met
    as they would meet it and each fault has gone back to the piece.
  - P1.7: no line of pair's own work enters the user's conversation, and a notice that needs
    nothing of them never reaches it: the one thing of pair's that shows there is a point.
  - P1.8: each point reaches the user whole, with all that its piece's session said in that turn, and
    no piece's session can reach the user's conversation itself.
  - P1.9: how each piece goes shows to the user at a glance, next to where they write, and never in
    the talk, and pair tells more only when they ask.
- P2: nothing lost between conversations and computers
  - P2.1: the user's values, and where each piece stands and how pair handles it, live in a
    private repository of the user's own, which outlasts every conversation and every computer.
  - P2.2: each change to them is kept on the computer at once, and reaches every other computer
    with the first send that the network lets through.
  - P2.3: pair, started in any conversation, learns from what it kept where each piece stands,
    what it's for, and who settles what in it, and asks the user only what that doesn't show.
  - P2.4: a piece runs in one session on one computer at a time.
  - P2.5: a piece moves to another computer only on the user's word, and only once all it made lies
    where every computer reaches it.
  - P2.6: a piece's session whose context runs large starts anew only while it waits at a turn's
    end. It goes on from where it stood, with no other piece held up and nothing asked of the user.
  - P2.7: a piece that runs on no computer starts again only on the user's word, and each piece
    they don't name stays as it stood.
- P3: the user's few values, in their own words
  - P3.1: pair judges each point by the user's few values, and keeps no rule for each case, as such
    rules pile up into the trivial many that no one can use.
  - P3.2: the values change only on the user's word, and are kept only in words they agreed to.
  - P3.3: a wish that holds for one repository, or for any user of pair, lies in that repository's
    or pair's own review, as an issue.
  - P3.4: no secret enters the private repository, whoever writes it.
- P4: many pieces at once, none waiting unseen
  - P4.1: each piece answers one request, on a branch, in a worktree, and in a session of its own.
  - P4.2: pair hears, without looking at any piece, of each piece that starts to wait on the user,
    at once, whenever it happens. The user hears of each that needs them as a point, and
    otherwise at the next start of a conversation.
  - P4.3: a piece that waits on the user holds up only itself.
  - P4.4: pair works with the user the same way whatever they run their sessions in, and needs
    nothing beyond Claude Code.
  - P4.5: pair's conversation holds only the talk and the points.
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
  Holds the user's values, and where each piece stands and how pair handles it, for every computer
  of the user's and no one else.
- Value\
  One thing that the user values in their work, in their own words, by which pair judges each point.
- Piece of work\
  One request run through rn, from its start to its merge or its cancel.
- Session\
  One conversation of Claude Code that runs rn on a piece, with pair as its user.
- Notice\
  A report that pair gets without looking: that a piece's session started or ended a turn or
  cleared its context, or that CI failed anew on an open pull request or passed a mend. From the
  notices, pair learns of each piece that waits on its user, runs large, or was stopped, and of
  each failure to mend and each mend to merge. Each is settled by pair's notice agent or becomes a point.
- Point\
  A notice that needs the user's own decision, put in their terms with options and pair's
  recommendation, and holding all that its piece's session said in that turn. It waits on the user
  from the moment it shows over their prompt, and stays open until their answer reaches its
  piece.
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
- The values lie in one JSON file, `knowledge.json`, as the field `values`, checked by a schema,
  and each keep replaces the file whole. [P3.1, P3.2]\
  Intent: pair reads all the values at each start, as it judges each point by all of them; the
  file is named for what pair knows of its user, so that it can hold more than the values later.\
  Over: a file for each lesson with an index, as the lessons piled up a rule for each case, nine on
  one user's first day, most restating one value; Markdown, as only JSON lets a script check the
  form.
- Where the private repository holds no README.md, pair writes one that says what each file holds
  and why. [P2.1]\
  Intent: the user reads their records on GitHub, which opens the repository on its README.\
  Over: a README written over at each sync, as the sync would write over one the user wrote.
- Each piece has a record of its own, named by its repository and branch, and the record moves
  among the ended once the piece ends. [P2.2, P4.1]\
  Intent: no two writers ever write the same file, a pick-up reads only the pieces under way, and
  the ended stay for the user to look back on.\
  Over: one file of all pieces, as two computers' writes would clash in it.
- Each notice and each point stays on its computer. The piece's record keeps whether the piece waits on its user
  and whether all it made is pushed. It also keeps the piece's arrangements, each a sentence on how
  pair handles the piece, and its progress, a sentence or two on how far it got and what comes
  next. [P4.2, P2.5, P2.3, P3.4]\
  Intent: every computer sees what each piece waits on, and any conversation of pair goes on with
  each piece as the last one left it, without the user telling pair again what the piece is for or
  who settles what.\
  Over: the notices kept in the record, as a session's words may hold a secret.
- pair writes a piece's arrangements and progress in English, in its own words of fact, never in
  words that the user or a session said, and each write passes the same check for secrets as the
  values. [P2.3, P3.4]\
  Intent: the record holds only pair's account of what's settled and where the piece stood, and no
  secret reaches the private repository through it.\
  Over: the user's words kept as they said them, as the user turned that down; a session's own
  words, such as its last reply, as they may hold a secret.

### Components

![pair's components](images/components.svg)

- orchestrator (prompt)\
  Is the user's one contact: it talks with them, takes in each point as the words it was given, and
  gives their answers to the pieces.
- bell (mod)\
  Stands between pair's own work and the user's conversation: it starts the notice agent, runs
  the wait for notices and the CI watch, takes every notice and gives it to the notice agent, shows
  only the points that the agent raises, one at a time, whole in the conversation, and gives each to
  the orchestrator as a line the user doesn't see, ends the orchestrator's turn that needs no
  reply, and draws how each piece goes over the prompt.
- notice agent (prompt)\
  Stands in the user's place toward every notice, settling by their values each that the piece's
  purpose settles, and raising each other as a point in the user's terms, with its options. To
  settle one, it gives a piece the word, restarts a piece's session whose context runs large,
  starts the evaluator and the CI agent, and merges a mend that the evaluator passed. It keeps each
  piece's progress in its record at each turn's end that reaches it, handles each piece by the
  record's arrangements, and keeps a CI failure of a piece that runs on no computer with that
  piece. It runs as a session of its own, which bell starts, keeps no state of notices of its own,
  and shows nothing in the user's conversation.
- evaluator (prompt)\
  Meets, as the user would, what a piece hands over, its pull request whole, and each mend's pull
  request, before the user is asked to try or merge it, or the mend is merged.
- records (script)\
  Holds the private repository: the form of each record, no secret in it, and the same contents on
  every computer.
- sessions (script)\
  Holds each notice from the moment it comes, with its state: open, settled with the notice agent's
  reason, or raised as a point. It hands the points script each notice that becomes a point. It
  also holds how each session and each worktree, a mend's among them, runs on this computer with
  herdr or with Claude Code alone, and how each piece goes, and it alone gives each point the text of
  its whole turn. Through the records script, it records each turn's start and each end that waits. Where the records script refuses that record,
  the sessions script carries the refusal on the turn's notice as what stopped the piece.
- points (script)\
  Holds each point, whole as the sessions script gave it, and which one is open, and gives bell
  the oldest only when none is open. It takes a point only from the sessions script, and holds no
  notice.
- notice (hook)\
  Hands the sessions script, on every run, each turn's start and end in a piece's session and each
  clear of its context, each end with whether it waits, how much context the session uses, and the turn's last text.
- guard (hook)\
  Keeps each write into the private repository to the records script.
- CI watch (script)\
  Finds each new CI failure of the open pull requests, and each mend that CI passed, and hands
  only those to the sessions script as notices.
- CI agent (prompt)\
  Mends a failing branch's CI failures from what CI's records show, apart from the work that fails.

Strategies:

Facts below marked Read are in the mod API's files that Claude Code 2.1.352 ships with its
plugin-authoring skill, cited as `reference.md:<line>` and `claude-code.d.ts:<line>`. Facts marked
Seen are runs on 2026-12-18, the prototype pairbell's trial and the user's two trials of belltrial among
them, as the steering's decisions on those trials record them. Those decisions are in `.rn/20261218-pair-quiet-conversation/steering.json`
and open with the words A prototype mod, pairbell and The user's trial of belltrial. A fact marked Not yet tried is neither.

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
- The notice agent weighs each notice of a session and writes each point in the user's own terms,
  and bell shows it and the orchestrator reads it as written. This departs from the guide's
  [Messages](../../.claude/rules/plugin-development.md#messages), which puts each point to the
  person as given. The user's answer still reaches the session word for word. [P1.1, P1.3]\
  Intent: the one who knows the user and holds the whole decides what's theirs, and the one the
  user talks with says it as written, so that the user's conversation holds no judging.\
  Over: each point passed on as the session put it, as the user found such points hard to follow;
  the orchestrator weighing, as the pairbell trial of 2026-12-18 showed it answering notices that
  needed nothing with progress lines, against its instruction.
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
- The notice hook makes known each turn's start and end in a piece's session, and each clear of its
  context, to the sessions script. This departs from
  [the steering of pair's first development](../../.rn/20261212-pair-plugin/steering.json), which
  had each session tell pair by SendMessage. [P4.2, P4.3]\
  Intent: pair hears of each piece the moment it needs the user, every time, and spends no turn
  looking.\
  Over: an instruction to each session to tell pair, as a long session can lose it to compaction;
  pair looking at each session in turn, as the relay session found a question only when it next
  looked; herdr's state of each session, as only a user with herdr has it.
- bell is a Claude Code mod of pair, loaded with the plugin, and it takes each notice by
  running the sessions script's wait for notices itself, so that no model step and no line of the
  user's conversation stands between a notice and the notice agent. [P1.7, P4.2]\
  Intent: a notice that needs nothing of the user never reaches their conversation, as an
  instruction to the orchestrator to stay silent didn't hold.\
  Over: the orchestrator's own background wait for notices, as each end of it left a line in the
  conversation, during the user's exchange with pair too; a second conversation that the user
  opens, as the user would have to start and watch it.\
  Read: a plugin's `hooks/hooks.json` names under `modules` a hooks module that exports `register`
  (`reference.md:11-13`).\
  Seen: in the prototype pairbell's trial, the mod held pair's notices and submitted them as a
  prompt, and they reached the conversation only so.
- The notice agent runs as a session of its own, which bell starts as a background session of
  Claude Code's, as the sessions script starts a role. When none runs, bell starts one with the
  notice as its task, and it gives each later notice once the session's turn has ended, as the
  sessions script gives a background session a word. The agent's definition, from
  `domain/notice-agent.md`, asks the user nothing, and the session withholds SendMessage as the
  strategy on messaging says. [P1.1, P1.7]\
  Intent: no notice waits for an agent that isn't there, the agent settles at once whatever a
  point holds open, as only points wait on the user, and nothing of its work, nor any line that
  waits for it, shows in the user's conversation.\
  Over: a background agent of the user's conversation, started by `$.agent.spawn` and sent each
  notice by `$.session.send`, as the user's first trial of belltrial on 2026-12-18 showed Claude
  Code writing "Waiting for 1 background agent to finish" into the conversation after each turn
  that ended while the agent ran; a new session for each notice, as two sessions at once could
  answer one piece twice.\
  Seen: in the user's second trial of belltrial, 2026-12-18, a session started by `claude --bg
  --plugin-dir <plugin> --agent <plugin>:notice-agent --name "<name>" --permission-mode
  bypassPermissions -- <notice line>`, each later notice given by `claude stop <id>` and `claude
  --resume <sessionId> --bg -- <notice line>`, showed nothing in the conversation, neither its
  name, its commands, its results, nor a waiting line, and all three notices were done.\
  Holds not: a session that is in a turn is not stopped, as the stop would cut the turn short, so
  a notice that comes meanwhile waits in bell's queue.
- bell starts the wait for notices and the CI watch with `$.process.spawn` when pair's
  conversation starts, and starts each again at once when its process ends, so that no stretch of
  the conversation is left with no one waiting. A notice that comes while the process isn't there
  is kept by the sessions script as open, and the next wait prints each open notice first.
  [P4.2, P6.1]\
  Intent: pair hears of each piece and each failure whenever it happens, with no model step, and a
  process that ends, by a crash or by a reload of the mod, loses no notice.\
  Over: starting them from the orchestrator, as each start would be a line in the conversation and
  would depend on the model; one wait for both, as the CI watch looks every few minutes and the
  wait returns at once.\
  Read: `$.process.spawn` is a stream of the child's output pieces, and its loop ends at the child's
  exit (`reference.md:29`; `claude-code.d.ts:1790-1794`).\
  Not yet tried: whether the process ends with the mod's reload or the conversation's close, which
  the files leave to `$.process.open` alone (`reference.md:333`); the sessions script's own checks
  make a second wait or CI watch on one computer end at once.
- bell gives notices to the notice agent one hand-over at a time. A notice that it reads while the
  session is starting or in a turn waits in bell's queue until the turn has ended, and then goes
  to the session, in order. A notice lost from the queue, as with the mod's reload, stays open in
  the sessions script and comes with the next wait. [P1.1, P4.2]\
  Intent: one session answers each piece, no notice is dropped or settled twice, and what bell
  forgets the sessions script still holds.\
  Over: starting a session for each notice that comes during a turn, as two sessions could answer
  one piece twice.\
  Holds not: how long a turn takes isn't known, so the queue has no limit.
- bell hands each notice still open once the notice agent's turn has ended to the session once
  more, and asks the sessions script to raise as a point, as it came, each that's still open
  after that. Where the session failed or stopped, each notice still open becomes a point at once,
  with one more point that the settling stopped. [P1.1, P1.7]\
  Intent: no notice waits unseen on a session that has ended its turn, and no point that needs
  nothing of the user reaches them for want of a second look.\
  bell learns that the session's turn has ended as pair learns a role's: pair's Stop hook runs in
  the session and keeps its end in the ledger (plugins/pair/domain/scripts/sessions/role.py:39).
- The sessions script keeps a notice of a piece's session for the notice agent only where someone acts
  on it: a turn's end that waits, and a turn's start or end that carries what stopped the piece.
  While the session restarts, the script keeps each notice of it for the restart instead, and the
  restart hands on to the notice agent each notice that carries what stopped the piece. [P4.5, P4.2,
  P2.6]\
  Intent: the notice agent wakes only for what it acts on, as each wake spends the model. A restart
  still learns when the stop's turn ends and when the clear does.\
  Over: keeping every turn's start and end, as each notice that needed nothing woke the waiting
  conversation, which the user met on 2026-12-18 as a line at about each turn a session ended (issue
  #279, Situation).
- The sessions script alone holds a notice's state: open, settled, or raised. The notice agent
  changes it only by the sessions script's command, either to settled, with its reason, or to
  raised, with the point in the user's terms, and the sessions script hands the points script each
  notice that becomes a point. [P1.1, P1.7]\
  Intent: no step of the agent's whose omission lets a point slip past, as the default of a notice
  nobody settled is the user's, and one script holds the notices, so that the points script and
  the agent never disagree on which is open.\
  Holds not: the notice agent can still settle a notice that needed the user, as no script can
  judge it. Each settled notice is therefore kept with the agent's reason, as the strategy of the
  settled notices says.
- The sessions script keeps each settled notice with the notice agent's reason, on this computer, and the
  orchestrator lists them by a command of the sessions script when the user asks what was settled
  for them. [P1.1, P1.7]\
  Intent: the user can check what pair settled in their name, and a reason outlives the notice agent's
  restarts, as it isn't kept in the notice agent's context.\
  Over: the reasons in the notice agent's context, as a restart would lose them; the private
  repository, as a notice and its reason may hold a secret and stay on the computer.
- The points script gives bell one point at a time, the oldest first, and none while one is
  open. A point stays open until its answer reaches its piece through the sessions script, and no
  notice that needs nothing waits behind it. A point still open when the user's conversation ends,
  by its close, `/pair:dn`, or a crash, stays open on the computer; at the next conversation's
  start the points script gives it again, as the one point, before any other, and bell shows it
  and gives it to the orchestrator once, unless the conversation already holds its line, as after a
  reload of the mod or a resume. The next point shows only once the turn has ended, and in an
  idle conversation by a timer, never by a poll while a turn runs. [P1.2, P1.7, P2.3]\
  Intent: whether a point waits on the user is known from the script's state, not from a call that
  the model makes, so that the next point reaches the user only once they answer, and a point that
  its conversation left unanswered isn't lost. No other conversation holds it, as pair runs in one
  conversation on a computer at a time.\
  Over: a hold that the model sets by a tool, as the pairbell trial showed a hold stopping delivery
  while the user's own turn ran and again at the next point, so that four notices came late
  together; a quiet period after the user's send, as with no notice entering the conversation no
  delivery meets an exchange; a poll that runs inside a turn, as the point that the orchestrator's
  answer closes would be followed by the next one in that same turn, which the model reads before
  the user answers and may say again.
- bell shows a point whole to the user in the conversation, as a system row of the mod's named
  `pair.point`, holding its question, its options, pair's recommendation with its grounds, and
  what the piece said in that turn, and gives the orchestrator the same point as a user line that
  the user doesn't see. The row is appended by `$.session.append` and drawn whole by the mod's
  `ui.render` of that name, once the points script gives the point, and the user line is appended
  with it. The orchestrator reads the point with the user's next send, as a user line waits for the
  next turn. Until the user answers the point, no other point and no work of pair's own enters the
  conversation, so the point stays the last thing in it, and no other means keeps it in sight. [P1.2,
  P1.3, P1.8]\
  Intent: the point stays in sight whole while the user talks of something else, because nothing
  enters the conversation after it, and no prompt is submitted in the user's name, so that nothing
  shows as the user's words and no empty turn's end makes Claude Code ask for a visible reply.\
  Over: a point in the band, which the user's choice of 2026-12-18 made after the first trial
  of belltrial showed a row scrolled out of sight, and which the user revoked on 2026-12-19, as that
  row scrolled away only because the point wasn't kept last, and a means that keeps it in sight
  beside the conversation moves the point where it isn't read with the talk; a prompt that the mod
  submits, as the pairbell trial's prompt showed as the user's words three times, twice for
  notices that needed nothing; a tool that the orchestrator calls after it puts the point, as the
  trial showed the turn's end empty so that Claude Code asked for a visible reply and the point was
  put twice, both times.\
  Read: `$.session.append` takes a `system` row, which the model never reads, named by the calling
  plugin, and the terminal draws a named row that has text by raising `ui.render` at the plugin and
  the name's component with `props` `{ text }`, where the engine's own drawing ends in the text's
  first line (`reference.md:269-271`; `claude-code.d.ts:16753-16765`); it takes a `user` row, which
  the model reads and the person doesn't see as typed (`reference.md:265`;
  `claude-code.d.ts:4122-4135, 16697-16730`), and a `user` row waits for the next request of its
  loop, on an idle main the next turn that calls the model (`reference.md:267`;
  `claude-code.d.ts:16713-16716`).\
  Seen: in the user's two trials of belltrial, 2026-12-18, the unnamed user line reached the model
  as a system-reminder and did not show on screen, and a point's four lines showed in the
  talk. Not yet tried: the named row `pair.point` drawn whole by the mod.\
  Holds not: the row shows at once, while the user reads or writes too. The mod doesn't cut any
  reply of the model.
- The orchestrator gives the user's answer to the piece by the sessions script's `session say`,
  which closes the point, and ends a turn that needs no reply with bell's own tool, whose call
  bell answers with `isEnd`. The next point shows once the turn has ended. At a send of the
  user's that doesn't answer the open point, the orchestrator says so by bell's second tool,
  answers it, and the point stays open. A turn that begins while a point is open ends only once the
  point is closed or the orchestrator has said the send isn't the answer, held by bell: its tool
  that ends the turn answers a held turn with no `isEnd`, and a turn that ends in text is sent back by
  the Stop hook. [P1.2, P1.7, P5.1]\
  Intent: a turn with nothing to tell the user ends with no text, so that the conversation holds no
  progress line such as 「再開しました」, and the user's answer reaches its piece word for word; and
  no point stays open for want of the model's answer, which the model alone gives by the script, as
  the user's 「できるだけ全部仕組みで」 asks that the mod hold what it can.\
  Over: a closing reply of the orchestrator, as the trial showed it answering notices that needed
  nothing with progress lines, against its instruction.\
  Read: a `tool.run` answer of `{ result, isEnd: true }` ends the turn once the reply's calls have
  their results, and the Stop hooks run and cannot send the model back
  (`claude-code.d.ts:20922-20927`; `reference.md:471`); a `classic.Stop` answer of `{ block }` sends
  the model back for a turn that ended in text (`claude-code.d.ts:1936-1945`), read in the types, not
  seen in a run.\
  Seen: in the prototype's trial, the model called its `point_open` tool, and the call, answered with
  no `isEnd`, left the turn's end empty, so Claude Code asked for a visible reply and the model put
  the point twice. Not yet tried: that an `isEnd` answer ends the turn with no such ask.
- bell draws how each piece goes as a line of its own, one for each piece, in its row of the band
  over the prompt, from what the sessions script holds, refreshed by a timer, and nothing else
  there; the open point shows in the conversation, as the strategy of showing a point says, and the
  line of a piece whose point waits reads as waiting for the user's answer. A piece that runs on no computer
  has a line too, with the stage `stopped` and its record's progress, which holds each CI failure
  that waits with it, and the failure also comes as a point that asks whether to start the piece
  again. [P1.9, P1.2, P2.7, P6.6]\
  Intent: the user sees where each piece stands at a glance with no line in the talk. A piece that
  runs nowhere and its failure reach the user by the band and the points, so that the orchestrator
  prints neither.\
  Over: the orchestrator printing where each piece stands, as each such line enters the talk and
  scrolls away what the user must answer; the user's own status line, as it's their setting.\
  Read: an `AbovePrompt` hook answers the plugin's own row of the band over the prompt
  (`claude-code.d.ts:15886-15895`; `reference.md:211`).\
  Seen: in the prototype's trial, a line showed over the prompt; in the user's second trial of
  belltrial, 2026-12-18, two piece lines showed there and stayed in sight through every later turn.\
  Holds not: a row past the band's limits draws nothing, and the person may collapse the band
  (`claude-code.d.ts:15889-15898`), so the [software design](software-design.md) sets how many lines fit.
- The sessions script alone gives a point the text of every reply that its session wrote in the
  turn the point comes from, in order. The notice that the hook hands it carries the turn's last
  text, taken from the hook's input; when the notice agent raises the notice as a point, the script
  reads the turn's earlier texts from the session's transcript and hands the points script the point,
  in the terms the agent wrote, with all the turn's texts. The notice agent and the points script
  hold none of it. [P1.8]\
  Intent: a point reaches the user whole, as a point cut short, as this work's own first question
  was, can't be answered, and one component builds it, so that no two parts of it disagree.\
  Rests on: the hook's `last_assistant_message` is the text of Claude's final response, and the
  transcript file is written asynchronously and may lag, so it may not hold the turn's last
  messages when the hook fires (https://code.claude.com/docs/en/hooks.md#common-input-fields). The
  script reads the transcript only when the point is raised, a moment after the hook fired. Seen
  on 2026-12-18: in the transcript of the session that made this document, the command
  `jq -c 'select(.type=="assistant")|[.message.content[]?.type]' <transcript>.jsonl` prints
  `["tool_use"]` and `["text"]` lines in turn, each a separate entry, so a turn's texts lie apart
  from its last.\
  Over: the hook's last message alone, as a session that says its question in an earlier text and
  closes with a tool call would send only the close.
- No piece's session can message the user's conversation: pair starts each session of a piece, of
  the CI agent, of the evaluator, and of the notice agent with `--settings` that denies `SendMessage` and
  `ListAgents`, in both ways that sessions run, with herdr and as a background session of Claude
  Code. [P1.8, P4.4]\
  Intent: the one way left for a piece's question to reach the user is a point, one at a time, by
  the user's own terms.\
  Rests on: `deny` rules naming `SendMessage` and `ListAgents` remove both tools
  (https://code.claude.com/docs/en/cross-session-messaging.md, section Turn off cross-session
  messaging); deny rules are checked first, and a PreToolUse hook's decision doesn't bypass them
  (https://code.claude.com/docs/en/permissions.md). With no deny, the page says that where no
  `crossSessionInbound` setting applies, Claude Code decides from the two sessions' permission
  modes: a receiving session that bypasses prompts holds a message for approval and delivers it
  only when the sender identifies itself as also bypassing; a receiving session that prompts
  delivers each message and holds one only when the sender bypasses
  (https://code.claude.com/docs/en/cross-session-messaging.md#control-inbound-messages). A piece's
  session runs bypassing, and pair can't know the user's mode, so in either case something enters
  the user's conversation: if it bypasses, the message is delivered, and Claude reads it as a prompt
  and answers it; if it prompts, the message is held and an approval dialog opens there. The user's
  own `crossSessionInbound` of `hold` or `refuse` would also keep the message out, but pair doesn't
  write it.\
  Seen here, 2026-12-18, Claude Code 2.1.352: `claude -p --permission-mode bypassPermissions
  --settings '{"permissions":{"deny":["SendMessage","ListAgents"]}}'` has no SendMessage
  (ToolSearch: `No matching deferred tools found`), and does with no deny. `claude --bg --name
  t279deny --permission-mode bypassPermissions --settings '{"permissions":{"deny":["SendMessage",
  "ListAgents"]}}' -- 'Use ToolSearch with query "select:SendMessage" and then reply with exactly one
  line: SENDMESSAGE=present or SENDMESSAGE=absent. Do nothing else.'` answered
  `SENDMESSAGE=absent` in `claude logs`, the same without `--settings` answered
  `SENDMESSAGE=present`, and after `claude stop` and `claude --resume <session id> --bg` the denied
  one answered `SENDMESSAGE=absent` again. With herdr, `herdr agent start t279h --kind claude --pane
  <pane> -- --permission-mode bypassPermissions --settings '{"permissions":{"deny":["SendMessage",
  "ListAgents"]}}'`, then `herdr agent prompt <pane> '<the same question>' --wait`, `herdr pane
  read <pane>` showed `SENDMESSAGE=absent` and `bypass permissions on`.\
  Not seen: herdr's session without the deny, which answers present in the other two ways; a
  session that the user starts themselves, which pair doesn't hold; and a whole rn run under the
  deny. Denying `SendMessage` also removes messaging to subagents, and the files of rn 0.17.0 name
  no SendMessage (`grep -rn SendMessage` over them found nothing), so rn's own steps don't use it.\
  Over: a PreToolUse hook that knows the sessions pair registered, as it needs a lookup of each
  call that can fail open, where a setting given at a session's start has none, and as the setting
  holds in both ways with one value; the user's own `crossSessionInbound` of `refuse`, as it's
  a setting of theirs that pair doesn't write.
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
- The notice agent restarts a session whose context runs large through the sessions script, on the
  notice of a turn's end that waits, and the restart runs apart from the call. The sessions script
  gives rn's stop, clears the session's context once that stop's turn has ended, then gives rn's start once the clear is made known,
  before any other word reaches the session. [P2.6, P4.3, P5.1]\
  Intent: the session goes on from where rn kept it, the restart cuts no turn short, each word
  that pair has for it reaches the session that goes on, and pair's talk and the other pieces go
  on meanwhile.\
  Over: a restart at any turn's end, as a turn that ends with work in flight goes on once that
  work ends; the notice agent giving each of the three words, as it would spend a turn on each and
  could give one mid-turn.
- The sessions script alone holds how sessions run. [P4.4]\
  Intent: pair works the same with herdr and without it, and a change to either touches one part.
- The notice agent hands each try and each whole read of a pull request to a new evaluator. [P1.6,
  P4.5]\
  Intent: the user meets only what's ready, and pair's conversation keeps room for the talk.\
  Over: the notice agent or the orchestrator trying itself, as the tries would fill its context; the piece's own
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
- pair keeps each wish that holds for one repository, or for any user of pair, as an issue of that
  repository or of pair's. [P3.3]\
  Intent: a repository's rules and pair's way of working change by their own review, as any change
  does.
- The CI watch, a script that asks GitHub with no model, finds CI failures. It hands each finding
  to the notice agent as a notice through the sessions script, which keeps each, as the
  notice agent acts on each. [P6.1, P4.2]\
  Intent: watching costs the user nothing while nothing fails, and the notice agent waits on one stream
  of notices, as two waits would split them.\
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
  own in flight reaches the notice agent as a notice. The notice agent runs so too, started by
  bell. The restart of a piece's session runs apart from the call that starts it, and what stops
  it comes as a notice. This departs from the plugin guide's roles as subagents. [P1.7]\
  Intent: no role's end, and none of its waits on its own work, comes between the user's exchanges
  with pair, as all that pair hears of its work comes to the notice agent.\
  Over: subagents of pair's conversation, as Claude Code wakes the conversation at the end of each
  background task, as issue #273's Situation says of the CI agent and the evaluator, each leaving
  a line, and as the user's first trial of belltrial showed of the notice agent; a restart run in
  the background of the conversation, as its end woke the conversation too.
- The CI agent takes each cause from CI's records of the failing run and from the failing branch,
  with the words that show it. [P6.2]\
  Intent: pair acts on the cause as checked, and a mend undoes what failed, not what might have.
- The notice agent raises as a point a cause that the records don't show, with what the records do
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
- A new evaluator reads each mend's pull request whole, and the notice agent merges it once the
  evaluator passes it, with no word asked of the user. This departs from pair's merge only on the
  user's word, as the user gave that word once for every mend. [P6.5, P1.6]\
  Intent: pair asks the user nothing for a mend, and a mend reaches the work only once met by one
  who didn't make it.\
  Over: the CI agent merging its own, as it made what it would check.
- pair tells the session of the failing branch, through the sessions script as its user's input,
  that pair merged the mend, so that the session takes it in. [P6.4, P5.1]\
  Intent: the session goes on from the mended branch, and its next push carries the mend.

### Sequences

#### S2: a point from a piece's session to the user's answer

```mermaid
sequenceDiagram
  actor U as user
  participant PS as piece's session
  participant N as notice hook
  participant SS as sessions script
  participant PB as bell
  participant NA as notice agent
  participant PT as points script
  participant O as orchestrator
  PB->>SS: starts the wait for notices and the CI watch, and again at each end of either (Notice) [P4.2, P6.1]
  PB->>PT: at the conversation's start, asks for the point left open (Point) [P1.2]
  PS->>N: ends a turn that waits (Notice) [P4.2]
  N->>SS: hands the end, with whether it waits, the context's use, and the turn's last text (Notice) [P4.2]
  SS->>PB: prints the notice kept, to bell's wait (Notice) [P1.7]
  PB->>NA: starts its session with the notice, or gives the notice to the one that runs once its turn has ended, and holds one that comes meanwhile (Notice) [P1.1, P1.7]
  alt the piece's purpose and the user's values settle it
    NA->>SS: gives the piece the word, restarts it, or starts a role, and settles the notice with its reason (Notice) [P1.1]
    SS->>PS: the word as its user's own input [P5.1]
  else it needs the user
    NA->>SS: raises it as a point in the user's terms, with its options (Notice) [P1.3]
    SS->>PT: hands the point on, with all the session said in the turn (Point) [P1.3, P1.8]
  end
  PB->>NA: at its turn's end, gives each notice still open once more (Notice) [P1.1, P1.7]
  PB->>SS: at the next turn's end, raises each notice still open as a point as it came (Notice) [P1.1]
  PB->>PT: asks for the next point once the turn has ended, or on a timer while no turn runs (Point) [P1.2]
  PT-->>PB: the oldest point, when none is open (Point) [P1.2]
  PB->>U: shows the point whole in the conversation, its question, options, recommendation, and what the piece said (Point) [P1.2, P1.3]
  PB->>O: gives the same words as a user line the user doesn't see (Point) [P1.8]
  U->>O: sends the answer [P1.2]
  alt the send answers the point
    O->>SS: gives the answer word for word (Point) [P5.1]
    SS->>PS: the answer as its user's own input [P5.1]
    SS->>PT: closes the point (Point) [P1.2]
    O->>PB: ends the turn by bell's tool when nothing is left to tell [P1.7]
    PB-->>O: answers the call with isEnd, and the turn ends with no text [P1.7]
    PB->>PT: asks for the next point once that turn has ended (Point) [P1.2]
  else the send is something else
    O->>PB: says by bell's second tool that the send isn't the answer [P1.2]
    O->>U: answers it, and the point stays open [P1.2]
  end
  loop on a timer, whatever else goes on
    PB->>SS: asks how each piece goes (Piece of work) [P1.9]
    SS-->>PB: where each piece stands (Piece of work) [P1.9]
    PB->>U: draws a line for each piece in the row over the prompt, one waiting on the user's answer as such (Piece of work) [P1.9, P1.2]
  end
```

Strategies:

- `/pair:dn` stops each session by rn's own stop and removes its worktree, and stops the notice agent's session
  last, so that each notice that the stops make is taken. A conversation that ends
  without it leaves each session running, and keeps its notices, and the point that is open, for
  the next conversation. [S1,
  P4.2]\
  Intent: every piece lies on GitHub whole for a pick-up anywhere, and closing a window costs no
  piece its run.
- The orchestrator rewrites a piece's arrangements each time pair and the user settle or change
  one, the user's correction of how pair handled the piece among them. The notice agent rewrites
  the piece's progress at each turn's end of the piece's session that reaches it, and the
  orchestrator at `/pair:dn` from the last turn of the session's stop. The notice agent handles
  each piece by its arrangements. [P2.2, P2.3]\
  Intent: the record shows how pair handles the piece and where it stood at the last moment that
  pair knew of it, as a conversation can end without `/pair:dn`, and a piece stopped while it's
  being made keeps no progress of an earlier wait.
- pair starts a piece that runs on no computer again only on the user's word, and until then tells
  the user where it stood, with each CI failure of its pull request, by the band's line of the piece
  and a point that waits on their word, never by a line in the talk. pair mends such a failure only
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
Claude Code 2.1.352, the build whose mod API this document reads. bell starts with the
conversation. At its first start on a computer, pair asks the user for the name of their private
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
- bell runs in the Claude Code of the user's conversation, as the plugin's hooks module, and the
  notice agent runs as a background session of Claude Code's that bell starts, on each computer
  where pair runs. [P4.4, P1.7]\
  Intent: pair needs nothing beyond Claude Code for them, and they have no pane or worktree that
  the user would see among their own.\
  Over: the notice agent as a background agent of the user's conversation, as the user's first
  trial of belltrial showed a waiting line in the talk.

### Directory structure

```text
plugins/pair/                         what Claude Code installs for the user, with rn as its dependency
├── .claude-plugin/plugin.json
├── skills/
├── agents/                           the agents of the evaluator, the CI agent, and the notice agent
├── hooks/
│   ├── hooks.json                    the hooks and the hooks module that it names
│   └── register.tsx                  bell, the mod
└── domain/
    ├── orchestrator.md
    ├── evaluator.md
    ├── ci-agent.md
    ├── notice-agent.md
    ├── schemas/
    └── scripts/

dev/pair/                             what only pair's developers use

<pair's data folder>/                 what pair keeps on each computer, outlasting its updates

<private repository>/                 the user's own, private, on GitHub
├── README.md                         what the repository holds and why, where the user made none
├── knowledge.json                    the user's values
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
| Data compatibility testing | Parts | Quality | During the work | pair reads, without loss, each piece's record that each earlier version of pair wrote, and leaves the lessons of an earlier pair as they were. |
| Security testing | Architecture | Quality | During the work | Each write into the private repository other than by the records script, and each that holds a token, a key, or a password, is refused. |
| Contract testing | Architecture | Quality | Apart from the work | For each recorded step, each outside program that pair's scripts run gives the same result as its double, and each session's transcript of Claude Code holds the context's use where its double does, and each call of the mod API that bell makes answers as the files' types say where its double does. |
| Scenario testing | Product | Quality | At stages | The user's E2E run reaches its result with no stop that a fault caused: several pieces at once from request to merge, with points settled or brought to the user, the user's values asked for and kept, a need kept as an issue, a new CI failure of an open pull request mended and merged with nothing asked of the user, a piece's session whose context ran large started anew at a pause and gone on from where it stood, the user's conversation holding no line of pair's own work, the notice agent's work showing nothing in it, each point reaching them whole and alone in the conversation, the last thing in it until they answer, and each piece's progress shown over the prompt, and the work stopped and picked up on another computer, each piece going on from its arrangements and progress, and only once the user names it. |
| Installation testing | Product | Quality | At stages | Once ccpm's marketplace lists pair, it installs with rn by its README's commands in a fresh home. |
| Configuration testing | Product | Quality | During the work | Every case passes on Python 3.9 and on the newest Python, and each case of how a session runs passes with each way of running sessions that pair supports, and a session that pair starts has no SendMessage in each of them. |
| Conformance and compliance testing | Product | Quality | During the work | Claude Code's strict check of the plugin passes, and the check of the mod's source reports each call that bell makes. |
| Migration testing | Product | Quality | At stages | A private repository that an earlier pair wrote keeps its lessons and records as they were, and pair asks for the user's values once and goes on with each piece. |

