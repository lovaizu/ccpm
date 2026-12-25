# spot architecture

Whoever changes spot finds here where the change belongs, by the table under
[Directory structure](#directory-structure), and what it must keep, by [Principles](#principles) and
the section of the part that it changes.

## User stories

Each story serves the objective and the key results of [spot's product vision](product-vision.md)
that its group names. Where a story of the first group and one of the second pull apart, the first
group's holds, as its key result comes first. The trust that S6 keeps gives way to no other story.

- Feedback given without waiting, and fixed as the user meant (O1, KR1.1)
  - S1: the user wants their feedback on the exact lines or words that they mean, or on no file,
    answered and fixed beside where they meant it, while they read on and send more.
  - S7: the user wants each piece of feedback that they give on the page followed in every later
    answer, without giving it again.
  - S8: the user wants to talk in the terminal about what they said on the page, without telling it
    again.
- What Claude Code made, seen as its readers meet it, so that what to fix catches the eye (O1,
  KR1.2)
  - S2: the user wants to review what their branch's pull request changes, with each fix in it the
    moment that it's made.
  - S3: the user wants to review an HTML file, such as a slide deck, as it looks and works, and give
    feedback on what they see.
  - S4: the user wants to read the prose of any file, and of its diff, in their own language,
    English or Japanese, from top to bottom as if it had been written in that language for them, and
    give feedback on what they read.
  - S9: the user wants to read a JSON file of any shape as a document, without reading braces and
    quotes, and give feedback on any part of it.
- A review at the time that suits the user (O1)
  - S5: the user wants to stop reviewing and pick it up later, in this session or a later one, where
    they left off.
- A page that the user can trust with what Claude Code made (O1)
  - S6: the user wants nobody else to reach their code through spot.

## Solution strategy

Each decision rests on the source that it links, or on the issue or the measure that it gives. With
none of these, it's spot's own judgment.

TODO(rn@ccpm): the layers of the server and the mod, with the contract, the server's own reads, the
cache of the pull request, and each change kept before it's told. Until they're built, the mod
starts a script for each read.

TODO(rn@ccpm): the layers of the page, with its state as State gives it, a file that fails without
its threads, and a failed translation asked for again. Until they're built, the page's state and its
API client are global variables that any layer imports.

### Principles

spot hands each comment, with the exact place that it's on and all that the page has said so far,
to a Claude Code worker of its own, and keeps the talk and the fix beside that place on the page, so
that the user reviews on without waiting, leaving the page, or saying a thing twice.

- P1: the exact place
  - P1.1: each comment carries the lines that it's on, in the version of the file that the user
    saw, with the words that they selected there.
  - P1.2: a pick on what the page draws, such as a rendered block, an element of an HTML file, or a
    translation, names the source lines that it comes from. A pick on a part of a JSON file
    names that part's path in the JSON, such as `values[2]`, beside its lines.
  - P1.3: where the file changed under a pick since the user saw it, no comment opens on it.
- P2: no waiting
  - P2.1: each comment and reply starts the moment it's sent, whatever the terminal's session is
    doing.
  - P2.2: the work on one file goes one at a time, in the order sent, and the work on other files,
    or on no file, goes alongside it.
  - P2.3: a choice or a permission that a work needs is asked in its thread. No other work waits on
    a choice, and only the later works on the same file wait on a permission.
  - P2.4: a fix shows on the page the moment that the file changes: the page draws that file anew
    wherever it shows it, and draws no other file anew.
  - P2.5: the terminal's session goes on undisturbed, and learns at its next turn what was said on
    the page and what each work changed.
  - P2.6: what the user opens shows without waiting for the session.
- P3: what the user sees and types, kept
  - P3.1: as a message comes or a file changes, all that doesn't show the changed file stays as
    drawn: the threads and each message in them, with the user's selection, images, and diagrams.
  - P3.2: when the file changes, what the user types, its caret, and the text that an input method
    still converts stay as the user left them.
  - P3.3: a file shown again after a change opens where the user was in it.
  - P3.4: a reload, a stop and a start, or a resumed session brings back the open threads, the file
    and the mode, and the works that still run.
  - P3.5: what the user sends shows as sent only once it's kept, and else stays where they typed it,
    with why.
- P4: a thread read at a glance
  - P4.1: each message gives its conclusion and its reason in a few plain sentences, in the
    comment's language.
  - P4.2: each comment shows whether its work waits, runs, or is done.
  - P4.3: a work that fails, or that the user stops, says so in its thread, and the comment goes
    again as it is.
- P5: the code stays the user's
  - P5.1: only the page that the user opened, on their machine, reaches spot.
  - P5.2: a file shown as it looks runs apart from the page.
  - P5.3: what spot itself sends of the repository's text goes only to Claude Code.
- P6: spending only on the user's word
  - P6.1: a file's prose is translated only once the user asks, and each block of it only until its
    whole translation came, for each way that the file shows, each language, and each model that the
    user picks for it, so that a change of the file has only what changed translated again.
- P7: the way the user already works
  - P7.1: a comment or a reply goes by the keys that send in the user's Claude Code prompt.
  - P7.2: the works run on the session's model until the user picks another on the page.
  - P7.3: spot asks nothing as it installs, and finds by itself where it runs.
  - P7.4: a file's prose is translated by the model that the user picks for it on the page, a pick
    apart from the works' model, and until they pick, by the one that reads most naturally.
- P8: code that its developer changes by what they know
  - P8.1: the page does each thing that its framework has a way for by that way, and by no way
    written by hand.
  - P8.2: each piece of what spot holds has one holder, and what can be worked out from another
    piece is worked out where it's needed.
  - P8.3: each thing that the page hears from the session goes to the one place that holds what it
    says, and a check finds one that no place takes.
  - P8.4: how a file shows and how its diff shows each change without the other, and what both show
    lies in one place.
  - P8.5: each value's type holds what the value is, and data from outside the code that comes in
    a wrong shape fails where it comes in, saying what came.
  - P8.6: each part answers for one thing, and what depends on what runs one way, so that a change
    stays in its one place.
  - P8.7: each thing outside spot, such as Git or Claude Code, is reached in one place, and the rest
    is tried without it.
- P9: said once
  - P9.1: the terminal's session knows all that was said on the page, as it's said.
  - P9.2: each work is given all that was said on the page up to the moment that it starts or goes
    on, and nothing of the terminal's conversation.
  - P9.3: what was said on the page lasts as long as the working tree that it was said in.

### Concept model

- Pick\
  The lines that the user points at or selects, with the words selected, named in the version of
  the file that they saw, and with the part's path where it's on a part of a JSON file.
- Thread\
  Holds the talk on one comment, the replies and the works' messages among it, and where its work
  stands.
- Work\
  One run of Claude Code on a comment or a reply.
- Handover note\
  What a work tells the terminal's session as it ends: what it changed, and what it left open.
- Review\
  All that was said on the page in the working tree, the resolved threads' talk among it, which
  each comment's work starts with.
- Command, Event\
  A command is what the page asks of the session, such as a comment to work on or a passage to
  translate. An event is what the server tells the page as it happens, such as a thread that changed
  or a part of the answer to a command.
- View\
  Where the user stands, such as the file, the mode, and the open card, and the messages that they
  have seen, kept for the next visit.
- Preferences\
  What the user sets on the page, alike in every repository.
- Translation\
  One block of a file in the page's language, its prose translated by one model: a paragraph, a
  heading, or a table's cell of a rendered Markdown file, a text that a rendered HTML file draws, or
  a run of whole lines of a file's source.
- Names\
  What each thing that a file tells of is called in the page's language, and how each label that
  opens lines in several places, such as `Note:`, is worded, so that every translation of the file
  says it the same, whichever model writes it.

### Components

- page (Solid web app)\
  Answers for what the user sees and types, and for the lines that each pick names, with the path of
  a part of a JSON file.
- picker (script)\
  Answers for what the page knows of a shown HTML file, such as what the user picked in it, and for
  the file's text in the page's language.
- server (Bun server)\
  Answers for the review and its threads, for what the page and a shown HTML file read of the
  repository and its pull request, and for telling the page of each file that changes, whoever
  changed it.
- /spot:up, /spot:dn (skill)\
  Let the user or Claude start spot for the session and stop it.
- mod (mod)\
  Answers for which work takes each comment and reply, and when, and for what the session and each
  worker read of the page, as the one part that reaches Claude Code's engine. It also tells the
  server what the session does.
- worker (agent)\
  Answers for one comment's work, as the feedback of the review asks, and for all that its thread
  says.
- main loop (prompt)\
  Keeps the user's talk in the terminal apart from the page's comments, and takes in what was said
  on the page and what each work changed.

#### Layers

![The layers of spot's page, server, and mod](images/layers.svg)

With a capital, App and Page name the two upper layers of the page.

| Part | Layer | What it answers for | What it uses |
|---|---|---|---|
| page | App | Makes the one API client, links to the server, and holds what is the same whatever the page shows. | Page, the API client |
| page | Page | Lays out the panes, holds what the user decides of the view, asks the server for what it shows, and sends what the user writes with the place that it's on. | Feature, UI component, the API client that App hands it |
| page | Feature | Shows one thing that the user reviews by, such as a file, a diff, or the threads, and tells Page by a callback what the user wants. | UI component |
| page | UI component | Shows one thing that looks alike wherever it stands, such as a button. | Other UI components |
| server | main | Reads the settings, makes Infra, hands it to Domain, and starts the handlers. | Every layer of the server |
| server | Handler | Lets a request in or refuses it, checks its form, and answers with what Domain gives. One handler serves the page, and one the mod. | Domain |
| server | Domain | Decides what the review holds and where each comment stands, which files may be read, and what the pull request changes. | Infra, only as main hands it |
| server | Infra | Reaches Git, GitHub, the file system, and spot's own records, each in one place. | What lies outside spot |
| mod | Handler | Hears Claude Code, pulls the page's commands, and has Claude Code do what Domain decides. It's the mod's main too. | Domain, Infra, Claude Code's engine |
| mod | Domain | Decides which work runs when, what Claude Code reads of the page, and how a translation is asked for. | Infra, only as the Handler hands it |
| mod | Infra | Reaches the server, in one place. | The server |
| all three | contract | Gives the form of all that the page, the server, and the mod send one another, with the one list of events, of languages, and of models. | Nothing of spot |

Strategies:

- Each part is split into layers by what each layer answers for, a layer imports only what this
  table names, and the linter refuses an import that goes against that. [P8.6]\
  Intent: a change to a layer reaches only the layers that use it, as in [presentation, domain, and
  data layers](https://martinfowler.com/bliki/PresentationDomainDataLayering.html) and in a
  [one-way
  codebase](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md).
- Only App and Page call the API. A Feature takes what it shows, and what it can ask for, in its
  props, the threads and what the user does to them as one object. The page's words alone come from
  a context, as every part shows words. [P8.6, P8.7]\
  Intent: a Feature's props say all that it depends on, and it's tried with no server.
- Domain imports no Infra: main makes Infra as the server starts and hands Domain what it needs, by
  the [dependency
  rule](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html). [P8.7]\
  Intent: what spot decides is tried without Git and with no server started.\
  Over: an interface declared for each thing outside, as each has one implementation, and the
  interface would be one more thing to keep in step.\
  Over: a wrapper around Claude Code's engine, as the mod runs nowhere else, and its tests already
  stand in for the engine by what it was recorded to give.
- The server reads the repository in its own process and answers the page at once, running Git and
  `gh` beside its other answers. [P2.6]\
  Intent: a file opens without waiting for the session, and a slow answer of GitHub holds up
  nothing else.\
  Over: a script that the mod starts for each read, as one file took 154 ms, most of it until the
  mod's next pull, where the server's own read took 1 ms on 2026-12-24 (issue #288).
- Git is called in one place and `gh` in another, both in the server's Infra. [P8.7]\
  Intent: how spot asks Git changes in one place.
- The server reads the repository and keeps the review, while the mod turns comments into works and
  holds their order. [P2.2, P3.4]\
  Intent: the works go on in order while the server is stopped.
- The form of each piece of data that two parts share is written once, as a valibot schema whose
  type the code takes. Each part checks by it what comes in, and the linter refuses a type taken on
  the code's word. [P8.3, P8.5]\
  Intent: the type check finds a form or an event that one side alone changed, and whoever sent a
  wrong shape reads what to fix.
- The page is built on Solid 2, and meets each case that Solid 2 has a way for by that way, the
  state and what loads from the server among them. [P8.1]\
  Intent: a developer who knows Solid 2 reads and changes the page by what they know, and Solid
  holds the cases that a hand-written way had to check, such as an answer that comes after a newer
  one was asked for.\
  Over: a library for queries, or the router's own, as Solid 2 loads again what a change touched,
  and a change comes with no navigation.
- A test stands in only for what lies outside the part that it tries: the page's parts take a
  double of the API, and the mod's a recorded engine. Git runs as itself, and one test joins the
  real mod to the real server. [P8.7]\
  Intent: a developer learns within seconds what a change broke, and where the two processes meet,
  the real ones show it. A few tests at the joins and many below them follow the [test
  pyramid](https://martinfowler.com/articles/practical-test-pyramid.html).\
  Over: a double of the mod at each join, as the mod then took no notice of a refusal of the
  server, and no test showed it (issue #325).\
  Over: a target for the tests' time, as a target can be met by cutting a test that finds faults.

#### State

State is what the user decides and nothing else gives, or what a part must remember to go on. Each
piece has the one holder that this table names, which alone changes it. What is kept of it for a
later visit is a record, not a second holder.

| Holder | What it holds | How long it stays, and why |
|---|---|---|
| App | The token | As long as the page is open, from the page's address. [P5.1] |
| App | The language and the color scheme | Kept in Preferences. Until the user picks, the browser's. [S4, S5] |
| Page | Local or PR, and the open file | In the page's address, and in the View for the next visit. [P3.4] |
| Page | Rendered or source, and the messages that the user has seen | Kept in the View. [P3.4] |
| Page | The width of each pane, and whether the file list is hidden | Kept in Preferences. [S5] |
| Page | The open card, with the lines that a new comment is on | Kept in the View, and closed as the user turns to another file. [P3.4] |
| Page | What the user is writing, by its place: a comment's or a reply's text, and the options picked on a card | Until the server has kept it. It stays as the user turns to another file, and a reload drops it. [P3.2, P3.5] |
| Page | Whether Translate is on | For the open file alone, as the user asks file by file. [P6.1] |
| Page | The heading that a followed link names | Until the page has scrolled to it. [P3.3] |
| Feature, UI component | What the user loses nothing by, such as a pressed button's wait, a measured height, or Point | As long as it's drawn. [P8.2] |
| server | The review, with the record of the View | In `.spot/`, as long as the working tree. [P9.3, P3.4] |
| server | The workers' and the translation's model, with the record of Preferences | In spot's data folder, in every repository. [P7.2, P7.4] |
| server | What the session does, the commands not yet pulled, and the permission requests not yet answered | While the server runs. A comment left unpulled shows as failed at the next start, to send again. [P2.3, P4.3] |
| mod | The works that run and wait on each file, each thread's worker, and what each worker has heard | As long as the session's process, with or without a server. A thing counts as heard once the worker has taken it. [P2.2, P9.2] |
| mod | What the works say while no server runs, and the review as last read | Until the next server takes it. [P3.4] |
| mod | The server's address and token | Kept by Claude Code from the session's end until it's resumed. [P3.4] |

The page only shows the threads, the session status, the models, the files, and the diffs, as the
server last gave them. From them and its own state it works out the rest where it shows, such as a
thread's state, the counts, the unread marks, and a diff's rows.

Strategies:

- What can be worked out from another piece is held nowhere, and each piece has a [single source of
  truth](https://react.dev/learn/sharing-state-between-components). [P8.2]\
  Intent: no two pieces can disagree, as [redundant
  state](https://react.dev/learn/choosing-the-state-structure) does.\
  Over: two holders kept in step by hand, as one written alone then showed a value that the server
  didn't keep.
- App makes Page once the server has told what the page starts from. The page reads the kept record
  only then. When it links again after it lost the link, it sends the server what it holds of the
  View and Preferences, and asks again for what it shows. [P8.2, P3.4]\
  Intent: the view starts whole, a change made while the link was down stays, and the page misses
  no file that changed meanwhile.\
  Over: the record read at each link, as it took back each change made while the link was down.
- Page, not the form, holds what the user is writing. [P3.2]\
  Intent: the user reads another file in the middle of a comment and comes back to it.
- The page shows a change of what the server holds, such as a thread or a picked model, only as the
  server gives it back. [P3.5]\
  Intent: what the page shows is kept.\
  Over: showing the change ahead of the answer, as the page would then take back what the user
  already read as sent.
- App hands each event of the server to the holder of what it tells, by the one list of events,
  from the page's start. [P8.3]\
  Intent: a developer follows each event to its holder at once, and no event comes before what
  takes it.\
  Over: a listener of each holder on the stream, as a holder that began to listen late lost what
  came before (issue #239).
- The page shows its words in English or Japanese, the one that the user picks or else the
  browser's, and translates the prose of a file or a diff into that language. [S4]\
  Intent: the user reads the page and the file's prose in one language.

#### Caches

spot keeps an answer that it could get again only where getting it again costs money or a wait that
the user notices. Losing either cache loses nothing of the user's.

| Cache | What it saves | When an entry goes | How large it grows | After a failure |
|---|---|---|---|---|
| Translations and names, in the browser's storage | The model's cost and wait | Never by age, as a changed text, model, language, view, or way of asking is another entry. Names go once they don't fit the file | Until the storage is full, when the page clears them all | What came whole is kept. The page asks once more by itself for what an ended reply left out, and for the rest once the user turns Translate on again |
| The branch's pull request, in the server | 0.6 to 0.9 seconds of `gh`, as measured on 2026-12-24, at each change of a file in PR mode | As a turn or a work ends, either of which may open, retarget, or merge a pull request | One entry for each branch, until the server stops | Nothing is kept, and the next ask runs `gh` again |

Strategies:

- The server keeps what `gh` says of the branch's pull request, by the branch's name, and gives it
  to the diff and to the page's header alike. [S2, P2.6]\
  Intent: a fix shows in PR mode without a wait for GitHub.\
  Over: a cache of the files and the diffs too, as the server reads a file in 1 ms, and a kept one
  could show an old fix.

#### Failures

| What fails | What stays, and what the user meets |
|---|---|
| The server can't keep a comment, a reply, or another change | It refuses the change and tells no one of it. What the user typed stays where they typed it, with why. [P3.5] |
| The server refuses what a work says or how it ended | The mod tells the worker that its message isn't in the thread, or the terminal how the work stands. [P3.5] |
| A record in `.spot/` or the data folder can't be read | The server doesn't start, and `/spot:up` names the file to mend. [P9.3] |
| The page loses the link | The page says so, keeps what it holds, and links again by itself. [P3.2] |
| A file or a diff can't be read | Its own place says why, and the threads beside it stay, with what the user types. [P3.1] |
| `gh` has no pull request to give, or fails | PR mode says why, and Local goes on. [S2] |
| A translation doesn't come, or doesn't fit | The page asks once more for what an ended reply left out. What still lacks its translation stays as written, with why. [S4] |
| A work fails, or the user stops it | Its thread says so, and the next work on the file starts. [P4.3] |
| The server stops by itself | The terminal says so, and the works go on until `/spot:up`. [P3.4] |

Strategies:

- The server keeps each change before it tells the page or the mod of it, and refuses the change
  where it can't. [P3.5]\
  Intent: whatever the page shows as sent outlives a stop.\
  Over: telling first, as in a trial on 2026-12-24 with `.spot/` closed to writing, a comment then
  stayed waiting, and nothing could stop it.
- The mod reads each answer of the server, and passes on a refusal in place of saying that the
  message arrived. [P3.5]\
  Intent: the worker writes again what the user would otherwise never read.
- What shows a file and what shows its threads fail apart, by [error boundaries in several
  areas](https://github.com/alan2207/bulletproof-react/blob/master/docs/error-handling.md). [P3.1,
  P3.2]\
  Intent: the user goes on writing beside a file that can't be read for a moment.

#### Extension point

Strategies:

- A file kind is the one extension point: it says which files it takes, and gives only the parts of
  the file and diff views that it shows otherwise, and the views do the rest. [P8.4]\
  Intent: support for one more kind of file is one module and one line, as it was for HTML and for
  JSON.\
  Over: an extension point for a language, a model, or a source of diffs, as spot has met no need
  to add one, and a point that no one uses [costs each other
  change](https://martinfowler.com/bliki/Yagni.html). The contract holds one list of each instead.

#### The works and what they hear

Strategies:

- The mod starts a worker of its own for each comment, a subagent in the background, and resumes it
  for each reply. [P2.1, P9.2]\
  Intent: a comment starts at once, whatever the main loop does, and each step reads only its
  comment and what was said on the page.\
  Over: the comment as a prompt of the main loop, as it waited behind the main loop's turns, and
  Claude Code ran no hook of a mod's own on it (issue #209).
- The mod runs one work at a time on each file, in the order that its comments and replies came.
  [P2.2]\
  Intent: two works that change one file at once may write over each other's change.\
  Over: one work at a time across the repository, as spot then refused the main loop's call to
  start an agent, which Claude Code showed as an error (issue #207).
- Stop and Resolve end a thread's work from the moment the mod takes its comment or reply. [P4.3]\
  Intent: the user often stops a comment right after sending it, and trusts that no worker changes
  the file after that.\
  Over: stopping only a worker that Claude Code had named, as a worker still starting then went on
  to change the file (issue #242).
- A worker writes to its thread only by spot's tool, and the mod finds the thread by the worker that
  calls it. [P4.1]\
  Intent: each message lands in its comment's thread, in order, while the work goes on.
- A worker that needs the user's choice asks it on a card by spot's tool, and ends. [P2.3]\
  Intent: a subagent can't use Claude Code's own question, and a worker that has ended holds back
  no other comment on its file.
- A permission request shows as a card in its thread. Where the terminal shows it too, the first
  answer counts. [P2.3]\
  Intent: the user answers where they work.
- What every worker must know lies in the worker's agent, and the mod's prompt holds only what
  differs from one work to the next. [P4.1]\
  Intent: Claude Code makes an agent's body the subagent's system prompt, so it reaches each worker.
- A comment made in PR mode tells its worker that it's on the pull request. [S2]\
  Intent: Claude Code commits and pushes its fix to the pull request with no word from the user.
- A working tree holds one review, which nothing clears by itself, and a thread that the user
  resolves leaves the page but stays in the review. [P9.2, P9.3]\
  Intent: each piece of feedback holds for every later comment on the work that the working tree
  is for.\
  Over: the thread let go as it's resolved, as each later work then knew nothing of its feedback,
  and the user gave the same feedback again in each thread (issue #298).\
  Over: a review for each conversation of the session, as a `/clear` or a new session within the
  same work then dropped the feedback given, and the user gave it again.
- The mod takes the review from the server as a work starts or resumes, not as its comment is sent.
  A new worker gets the review whole, never a summary, and a reply brings its worker only what was
  said in other threads since it last heard. [P9.2]\
  Intent: a comment that waited behind another work on its file gets the feedback given meanwhile,
  no feedback drops out on the way, and nothing reaches a worker twice.
- The mod adds to the main loop's conversation, with no turn, each comment, reply, and message as it
  comes, and each worker's handover note. It adds the review whole as a conversation starts, or as
  `/spot:up` starts the server where none ran then, and nothing again after a compaction, whose
  summary holds it. [P2.5, P9.1]\
  Intent: the main loop knows what was said on the page when the user talks in the terminal,
  neither takes a comment on again nor writes over a worker's change, and has room for the user's
  talk after a compaction.\
  Over: the handover notes alone, as the main loop then held three lines of each work and none of
  the feedback that the user gave (issue #298).
- While no server runs, the mod keeps what the works say and how they end, and hands the next
  server the works that still run. A resumed session starts the server on the same address, with
  the same token. [P3.4]\
  Intent: a work goes on across `/spot:dn` and `/spot:up`, and a page left open links again.\
  Over: failing each work that the last server left under way, as a work that succeeded then showed
  as failed.

#### Files and diffs

Strategies:

- The diff runs from where the branch left the pull request's base branch to the working tree,
  files not yet tracked included, as git on the user's machine reads it. [S2]\
  Intent: a fix shows the moment Claude Code writes it, whether or not it's committed or pushed.\
  Over: the diff that GitHub gives, as a fix would show only after its push.
- A pick on a diff lies on one side of it, in that side's version of the file, and holds every word
  that the user selected. [P1.1]\
  Intent: a line's number names a line only in its version of the file, and Claude Code reads the
  words that the user meant.
- A Markdown file's diff shows it rendered, each changed word marked where it stands wherever that
  reads better than two copies of its block, and any other file's diff is a unified one. [S2]\
  Intent: the user reads each changed word in its sentence.\
  Over: a removed block and an added block for every change, as the user then found a one-word
  change only by comparing the two copies by eye.
- A JSON file shows by the shape of its values, as headings, tables, and lists, and shows which name
  holds which to the eye and to a screen reader alike. A `.json` file that doesn't parse as strict
  JSON shows as code. [S9]\
  Intent: the user reads what the file says, whatever its shape, and no file shows worse than as
  code.

#### How an HTML file shows

Strategies:

- An HTML file, and each file that it loads from the server, goes out with a policy that sandboxes
  it with no origin of its own, and that lets only spot's page frame it. [P5.2]\
  Intent: the file's scripts reach neither the page, which holds the token, nor spot's API.\
  Over: the frame's own sandbox alone, as the file opened in a tab of its own would then run with
  the page's origin.
- The frame loads files through an address whose key is made from the token. The server gives a
  shown file no hidden file and no file that commonly holds a secret, by the same thinking as Vite's
  [`server.fs.deny`](https://vite.dev/config/server-options#server-fs-deny). Requests of the file to
  other sites aren't limited. [S3, P5.1]\
  Intent: the file shows with all that it loads, and what no page needs stays out of it.\
  Over: the token in the address, as the file's scripts read their address and could hand it on.
- The page and the picker talk by messages to any origin, and each takes only the other's messages
  of the form that it knows. [P5.2]\
  Intent: the frame has no origin to name, and a message of the file's own scripts gets no more
  than the picker's would.
- The server marks each start tag with its line in the source, and puts the picker first. The page
  finds a pick's lines in the source that the frame shows, not in the file as it now stands. [P1.2,
  P1.3]\
  Intent: a pick names the lines that the user saw, on an element that a script drew too, by the
  nearest element that the source holds, and the picker hears each event before the file's own
  scripts do.
- A click works as in a browser, and picks only while Point is on. A selection needs no Point.
  [S3]\
  Intent: the user turns a deck's slides and follows a link as usual.
- A change of the file, or of a file that it loaded, shows in a new frame at the old frame's
  fragment and scroll. [P3.3]\
  Intent: a change of the file's styles or scripts shows too, and the user stays where they were,
  such as on a deck's slide.

#### Translation

The page cuts a file into blocks, sends them in passages, each of blocks that follow one another,
and keeps what comes. The mod words each request and reads each reply.

Strategies:

- The mod asks the model in one completion with no tools, on Claude Code's own credentials, as soon
  as it takes the command. [P5.3, S4]\
  Intent: the translation comes soon, even while a turn runs, and stays out of the session's
  conversation.\
  Over: the browser's own translator, as the user found that it read poorly.
- The mod hands on each translation as the model writes it, once its block, or its piece of a run's
  prose, is whole, and the page shows each as it comes. What came before a reply broke off stays.
  [S4]\
  Intent: the user reads the top of the file while the model still writes the rest.\
  Over: each passage once its reply is whole, as the first translation of a slide deck of 27 lines
  then came after 17 seconds by Sonnet and 45 by Haiku.
- Every passage goes with the whole file, on a diff its side's, whichever model translates. [S4]\
  Intent: each sentence says who does what, as the whole file shows.\
  Over: each block alone, as nothing then tells what a word such as "it" stands for (issue #314).\
  Over: a part of the file alone, as Haiku then left sentences hard to make sense of.
- The first passage is short and goes at once. The others go side by side, once the first one's
  first translation came and the names came, or either failed. Where more wait than go at a time,
  each file's first passage and its names go ahead of the rest. [S4]\
  Intent: the top of a file just opened doesn't wait for a long one, and the others find the whole
  file in the API's cache, where reading it costs a fraction of sending it anew.\
  Over: every passage at once, as spot's README then cost about twice as much by Sonnet in a trial
  of 2026-12-24.
- Sonnet's passages after the first are longer than Haiku's. [S4]\
  Intent: each passage reads the whole file from the cache again, which costs little by Haiku and
  more by Sonnet.\
  Over: short ones for Sonnet too, as this document then cost over half as much again, and came only
  6 seconds sooner.
- A file has one set of names, which Claude Sonnet gives whichever model translates, and every
  passage goes with it once it's there. The names stay until they no longer fit the file. [S4]\
  Intent: every translation, by either model and after a change too, calls each thing what the user
  has read it called. Names that don't fit may be of another repository's file at the same path, as
  the repositories share the browser's storage.\
  Over: the names from Haiku, as they came after 19 seconds, where Sonnet's came after 10.
- The mod asks for a passage's translation straight away, with no planning first. It lets the model
  plan for the names, and where the page asks once more for what a reply left out. [S4]\
  Intent: the user starts to read sooner, and the names stay ones that a reader knows.\
  Over: a model that plans each passage first, as Haiku's first translation of spot's README then
  came after about 12 seconds in place of about 3 on 2026-12-25.\
  Over: no planning where the page asks once more, as Haiku then left 27 of 145 lines of prose in
  English in place of 9 that day.\
  Over: the names asked for with no planning too, as they then came out worse.
- Where a reply ended in its set shape but left out a part of what it was asked for, the page by
  itself sends the blocks left short alone, once more. Prose of the other language given back
  unchanged counts as left out. What the second reply leaves out too stays as written. [P6.1, S4]\
  Intent: the user reads down the file without meeting parts left in the other language, and pays
  again only for what may be missing.\
  Over: the parts left as written until the user opens the page anew, as the user then met lines of
  English in the middle of Haiku's translation.\
  Over: a third time, as the page would ask without end for a line that only reads like prose.
- Both models answer at low effort. [P7.4, S4]\
  Intent: the user understands either translation at the first read, and waits and pays no more than
  that takes.\
  Over: the default effort for Sonnet, as this document's opening then took 40 seconds in place of
  19, and cost more than twice as much.\
  Over: medium effort for Haiku, as spot's README then took 33 seconds in place of 19, and lost a
  block.
- A translation is found by its file, its language, its model, the block's text, the way that spot
  asks either model, and whether the view renders the file or shows its source. A file's names are
  found by the file, the language, and the way that spot asks for names. Where a run of lines ends
  rests on its own lines, not on where it lies in the file. [P6.1, P7.4]\
  Intent: a change of the file sends only the blocks whose text changed, a pick changed back sends
  nothing again, and no translation asked for in an earlier way stands among the new ones.
- The browser keeps the translation of each block that its reply didn't leave short. Of a reply that
  broke off, it leaves out the run that the last piece lies in. [P6.1]\
  Intent: nothing tells whether a run where the reply broke off had more prose to come.
- Where prose wraps over several lines, as a paragraph or a comment does, those lines go to the model
  as one, and the page lays the translation over the same lines. A line
  that may not go on with the one before stays apart, as does each line of a JSON file, and each of a
  passage that a diff marks only in part. [P1.2, S4]\
  Intent: a sentence takes another order in the other language, while each line of the file keeps
  its number, so that a comment on a translated line still names the file's lines, and a change in a
  diff shows on the line that the diff marks.\
  Over: the sentence asked for line by line, as Haiku then said the same on two or more lines in
  about ten places of spot's README in each run on 2026-12-25, and the whole file took 27 to 35
  seconds in place of 15 to 19.
- A model gets a run of source with its lines numbered, and gives back only the prose that it
  translated, which the page puts in its place in the line, or in the one other line of the
  passage that holds that prose where the model slipped on the number. What fits neither stays as
  written, and so does a line of a strict JSON file where the translation changes more than the text
  of its string values. [P1.2, S4]\
  Intent: the keys, quotes, and code of a line stay the file's own, so a slip of the model can't
  break them.\
  Over: each translated line whole, as 7 of 99 runs of one JSON file then came back broken by Haiku
  on 2026-12-22, and stayed in English.
- A view that shows a file's source sends each run that holds a letter, whatever its language, and
  the model leaves what is in the page's language already. [P6.1, S4]\
  Intent: the prose of a file reads in the page's language wherever it isn't.\
  Over: the file left as written where its letters are mostly in the page's language, as an English
  code file's Japanese comments then never translated on an English page.
- A comment on a translation names the line, the side, and the JSON path of the file as written, and a
  diff takes its changes from the files as written. [P1.1, P1.2]\
  Intent: Claude Code changes the part that the user meant.
- The picker puts each translation in its text's place in a rendered HTML file, and leaves as
  written a text whose translation doesn't keep its elements. [P1.2, P5.2]\
  Intent: what the file's scripts draw is translated too, and a pick names the same lines.\
  Over: the translated source loaded in the frame, as a file that the page handed it would break the
  sandbox that keeps the file's scripts from the page.

### Deployment

![spot's deployment](images/deployment.svg)

The user runs `/spot:up` in a Claude Code session in their repository, and opens the address that
it gives in their browser.

Strategies:

- The server is a Bun process of its own, which the mod starts and pulls from. [P2.1]\
  Intent: the mod's engine fetches but listens on nothing, so only a server of its own takes the
  browser's requests.
- The mod reaches the server over a Unix socket that only the user who started the session opens.
  [P5.1]\
  Intent: the side that starts workers and stops the server stays off the network, even where the
  page's port listens on every address of a sandbox.\
  Over: the mod's requests on the page's port, as anyone who reaches that port could send them.
- The token lies after `#` in the page's address, and the page sends it in a header. The server
  takes a request to its API only with the token, and a shown HTML file's read only with the
  key of its address, each only at the host that `/spot:up` gave and from no other site. The page
  itself opens without either, as it holds nothing of the user's until it asks the API. [P5.1]\
  Intent: a browser never sends what follows `#`, and sends a header only with the page's own
  requests.\
  Over: a query string, as it goes with every request and into logs.\
  Over: a cookie, as the browser sends it with requests that other sites start.
- The server listens on the loopback address. Inside a Docker Sandbox, it listens on every address,
  and where the user sets an address in Claude Code's environment, it listens on that one.
  [P5.1, P7.3]\
  Intent: only a port published to a sandbox's host needs every address, and spot learns that it
  runs in a sandbox from the environment, with no word from the user.
- The server listens on the first free port of a fixed range, and on a port that the system gives
  only where the whole range is in use. [P7.3]\
  Intent: the user publishes the range to a sandbox's host once, then opens each page that they run
  there with no other command.
- `.spot/` lies at the working tree's top, and ignores itself in git. [P9.3]\
  Intent: the user's own `.gitignore` stays untouched.
- The page is built ahead into the plugin, and the server hands it to the browser. [S1]\
  Intent: the user gets the page by installing spot, as a plugin installs no packages.

### Directory structure

```text
plugins/spot/                what Claude Code installs for the user
├── skills/                  /spot:up and /spot:dn
├── agents/worker.md         the worker
├── domain/main-loop.md      the main loop
├── contract/                the contract
├── server/                  the server
│   ├── main.ts
│   ├── handlers/            page, mod
│   ├── domain/              threads, files, diff, settings
│   ├── infra/               git, github, fileSystem, storage
│   └── picker.ts            the picker
├── hooks/                   the mod
│   ├── register.ts          its Handler
│   ├── domain/              workers, prompts, translation
│   └── infra/               serverClient
├── packages/                what the server and the mod carry of valibot
└── dist/                    the page, as built from dev/spot/src/
dev/spot/                    what only spot's developers use
├── packages/                the build of plugins/spot/packages/
├── src/                     the page's source
│   ├── App.tsx              App
│   ├── app/                 what App holds or runs for the whole page
│   ├── layouts/             Page, around what it shows
│   ├── routes/              Page, by what the address names
│   ├── page/                what Page holds
│   ├── features/            Feature
│   │   ├── sheet/           what the views and the kinds share
│   │   ├── file/
│   │   ├── diff/
│   │   ├── kinds/           each file kind's code, in a folder of its own
│   │   │   └── registry.ts  the kinds that the views reach
│   │   ├── feedback/        the threads and the comment form
│   │   ├── tree/
│   │   ├── session/
│   │   └── about/
│   ├── elements/            UI component
│   ├── translation/         what Page gets translations by
│   ├── api/                 what App makes the API client by
│   └── i18n/                the page's words
├── tests/                   the unit and E2E tests
└── images/                  this document's figures
```

Each change goes in the one place that this table names:

| What changes | Where |
|---|---|
| How wide each pane is, such as in a narrow window | `src/layouts/` |
| What the page asks for as a file or a diff opens, and what a comment carries of its place, such as the words that its lines held as the user saw them | `src/routes/` |
| How the page links to the server and sends a command, and what it holds of the threads and Preferences | `src/app/` |
| What the page holds of where the user stands and what they're writing, and for how long, and when it reads the repository again | `src/page/` |
| How the page asks for and keeps translations | `src/translation/` |
| How the threads look, and hold still while a work goes on | `src/features/feedback/` |
| How one kind of file shows | `src/features/kinds/<kind>/` |
| How a part shows that looks alike everywhere | `src/elements/` |
| Who gets in, and the form of an answer | `server/handlers/` |
| What the review holds and the View with it, and how a comment goes from waiting to done | `server/domain/`, threads |
| Which files the page and a shown HTML file read, and how an HTML file is marked | `server/domain/`, files |
| What PR mode lists and shows | `server/domain/`, diff |
| What Preferences hold, and which keys send | `server/domain/`, settings |
| How spot asks Git, or `gh` and when again, reads and watches files, or writes its records | `server/infra/` |
| Which work runs when, and when it stops | `hooks/domain/`, workers |
| What a worker and the main loop read of the page | `hooks/domain/`, prompts |
| How a model is asked for a translation | `hooks/domain/`, translation |
| What spot does as Claude Code tells it of a turn, a tool, or a session | `hooks/register.ts` |
| The form of what the parts send one another, or a list of events, languages, or models | `contract/`, and the type check names each part to follow |

Strategies:

- The folders carry the layers' order: `src/App.tsx`, `src/layouts/` and `src/routes/`,
  `src/features/`, `src/elements/`. Only App imports `src/app/`, only Page imports `src/page/` and
  `src/translation/`, and only App and Page import `src/api/`. These folders export functions that
  make a state or a client, never one already made. [P8.2, P8.6]\
  Intent: the linter holds each layer to its bounds by its folder.
- The code of each state lies beside the layer that holds it, and that of a state of one part alone
  in the part's own file, by [state
  colocation](https://kentcdodds.com/blog/state-colocation-will-make-your-react-app-faster). [P8.2]\
  Intent: a developer sees by the folder whose state it is.\
  Over: one folder for every state, as it didn't tell App's state from Page's, and a third of its
  files held the translation's logic and no state of the page.
- `features/file/` and `features/diff/` import neither the other. Each file kind's code lies in
  `features/kinds/<kind>/`, which imports no other kind and no view, and the views reach a kind
  only through `features/kinds/registry.ts`. What the views and the kinds share lies in
  `features/sheet/`. The linter refuses each import that crosses a kind's bounds. [P8.4]\
  Intent: a developer changes how a file shows, or how its diff shows, without reading the other,
  and a contributor adds or changes a kind with its folder and its line in the registry alone.\
  Over: what both show in `elements/`, as it knows of the threads, and a UI component knows nothing
  of spot.

## Test strategy

TODO(rn@ccpm): a smoke test for each main thing that the user does on the page, the layout tests,
and the cases that join the real mod to the real server. Until they're built, no test in a real
browser opens an HTML file, a JSON file, a translation, or a page left earlier, and of the layout,
the tests check only the width of the lane of threads and that each thread lies beside its line.

| Check | Test target | Kind | When | Exit criteria or measure |
|---|---|---|---|---|
| Lint | Parts | Quality | During the work | 0 findings. |
| Static analysis | Parts | Quality | During the work | 0 findings. |
| Complexity analysis | Parts | Quality | During the work | Each limit at the default of the tool that checks it. |
| Unit testing | Parts | Quality | During the work | Every case passes, those of the real mod joined to the real server among them. |
| Code coverage | Parts | Quality | During the work | 100% statement (C0) and branch (C1) coverage of the server, the mod, and the page's modules that draw nothing, as scenario and layout testing check what it draws, and the user judges what a new feature draws. |
| Data compatibility testing | Parts | Quality | During the work | The server reads, without loss, each kind of record that each earlier version kept in `.spot/` or in spot's data folder. |
| Security testing | Architecture | Quality | During the work | Each request that [Deployment](#deployment) and [How an HTML file shows](#how-an-html-file-shows) keep out is refused. |
| Contract testing | Architecture | Quality | Apart from the work | For each recorded step of Claude Code, GitHub's command-line tool, and the browser, the real thing gives the same result as the double. |
| Scenario testing | Product | Quality | During the work, in CI at each push, as each case replays a recorded run of the workers in minutes; and at stages, the user's E2E run in each work that changes a prompt, as only that run shows how the prompts and the parts work together on a real review | Every case passes, and each main thing that the user does on the page has a smoke test in a real browser among them, so that the user checks no page by hand for a change that adds no feature. The user's E2E run of a real review reaches its result with no stop that a fault caused: a later comment's worker follows the feedback of an earlier thread, the terminal's session answers what was said on the page, and the user understands a file translated by each model at the first read. |
| Layout testing | Product | Quality | During the work, in CI at each push, as widths and movement broke in issues #205, #257, and #297 | On each main screen in a real browser, the position and size of the elements, not a picture, show that nothing overlaps, runs out of its place, or gets too narrow to read. |
| Installation testing | Product | Quality | At stages | The README's commands install spot on a fresh system, and `/spot:up` opens the page. |
| Configuration testing | Product | Quality | During the work, as each setting is a case that runs in seconds | Every case passes inside a Docker Sandbox, outside one, and at an address that the user sets. |
| Conformance and compliance testing | Product | Quality | During the work | Claude Code's strict check of the plugin passes. |
