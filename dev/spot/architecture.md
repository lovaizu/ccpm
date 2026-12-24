# spot architecture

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
  - S6: the user wants their code to reach no one else, and no site that a file they review loads
    from.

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
  - P5.2: a file shown as it looks runs apart from the page, and reaches only its own folder of the
    repository.
  - P5.3: the repository's text leaves the machine only to Claude Code.
- P6: spending only on the user's word
  - P6.1: a file's prose is translated only once the user asks, and each block of it once for each
    language and each model that the user picks for it, so that a change of the file has only what
    changed translated again.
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

![spot's concepts of a comment and its work](images/concept-model-review.svg)

![spot's concepts that the page and the session hand on](images/concept-model-handoffs.svg)

![spot's concepts of what was said on the page](images/concept-model-said.svg)

- Pick\
  The lines that the user points at or selects, with the words selected, named in the version of
  the file that they saw, and with the part's path where it's on a part of a JSON file.
- Comment\
  What the user asks about a pick, or with no file at all.
- Reply\
  What the user says next in a thread, an answer on a card among them.
- Thread\
  Holds the talk on one comment, and where its work stands.
- Message\
  What a work says in its thread, a card that asks the user to choose or to allow among them.
- Work\
  One run of Claude Code on a comment or a reply.
- Handover note\
  What a work tells the terminal's session as it ends: what it changed, and what it left open.
- Review\
  All that was said on the page in the working tree, the resolved threads' talk among it, which
  each comment's work starts with.
- File\
  A file of the repository as the working tree holds it.
- Diff\
  What the branch's pull request changes in one file, with the fixes not yet pushed.
- Command\
  What the page asks of the session, such as a comment to work on or a passage to translate.
- Event\
  What the session tells the page as it happens: a thread or a file that changed, the answer to a
  command, or what the page starts from.
- Session status\
  What the session does beside the page, such as whether a turn runs and which branch it's on, so
  that the user looks after the session without leaving the page.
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
  What each thing that a file tells of is called in the page's language, so that every translation
  of the file by one model calls it the same.

Strategies:

- A pick on a diff lies on one side of it, in that side's version of the file, and holds every word
  that the user selected. [P1.1]\
  Intent: a line's number names a line only in its version of the file, and Claude Code reads the
  words that the user meant.\
  Over: one range across both sides, as no range of line numbers names it.
- A pick on a part of a JSON file names the part's path in the JSON beside its lines. [P1.2]\
  Intent: Claude Code changes the very value that the user meant, which a JSON file names by its
  path.\
  Over: the lines alone, as one line of a JSON file may hold many values.
- The view keeps the file and the mode for the next visit, and the page's address holds them during
  a visit. [P3.4]\
  Intent: a reload or a step back shows the same file and mode, and the next `/spot:up` opens where
  the user left off.\
  Over: the address alone, as each `/spot:up` then opened in Local mode.
- A translation is found by its file, its language, its model, the block's form and text, and the
  way that spot asks that model for translations. A file's names are found by the file, the
  language, the model, and that way. [P6.1, P7.4, S4]\
  Intent: a file opened again, or changed by Claude Code, sends only the blocks that the picked
  model hasn't translated yet, a pick changed back shows what that model wrote with nothing sent
  again, and no translation asked for in an earlier way stands among the new ones.\
  Over: one set of names for both models, as a user who switches because one model reads poorly
  would still read the names that it chose.\
  Over: the block's text without its file, as a block that two files hold would then stand in one
  of them by the other's names.
- A review holds each thread from its comment on, and a thread that the user resolves leaves the
  page but stays in the review. [P9.2]\
  Intent: feedback given in a resolved thread still holds for each later comment.\
  Over: the thread let go as it's resolved, as each later work then knew nothing of its feedback,
  and the user gave the same feedback again in each thread (issue #298).
- A working tree holds one review, which nothing clears by itself. [P9.3]\
  Intent: each piece of feedback holds for every later comment on the work that the working tree
  is for, and a working tree of its own for each pull request gives each pull request a review of
  its own.\
  Over: a review for each conversation of the session, as a `/clear` or a new session within the
  same work then dropped the feedback given, and the user gave it again.

### Components

![spot's components in the user's browser](images/components-browser.svg)

![spot's components in the Claude Code session](images/components-session.svg)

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
  codebase](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md).\
  Over: one module for all that meets Claude Code, as it grew to 703 lines that held the server's
  start, the requests, the works, and the permissions together (issue #325).
- Only App and Page call the API. A Feature takes what it shows, and what it can ask for, in its
  props, the threads and what the user does to them as one object. The page's words alone come from
  a context, as every part shows words. [P8.6, P8.7]\
  Intent: a Feature's props say all that it depends on, and it's tried with no server.\
  Over: the state and the API as global variables that any layer imports, as the component of an
  image then called the server by itself, and no props showed it.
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
  Intent: how spot asks Git changes in one place.\
  Over: each module calling what it needs, as five modules then called Git, and two of them had to
  keep the same commands in step (issue #325).
- The server reads the repository and keeps the review, while the mod turns comments into works and
  holds their order. [P2.2, P3.4]\
  Intent: the works go on in order while the server is stopped.\
  Over: the order in the server, as the works would stop with it.
- The form of each piece of data that two parts share is written once, as a valibot schema whose
  type the code takes. Each part checks by it what comes in, and the linter refuses a type taken on
  the code's word. [P8.3, P8.5]\
  Intent: the type check finds a form or an event that one side alone changed, and whoever sent a
  wrong shape reads what to fix.\
  Over: a type guard written by hand for each shape, which can drift from its type unseen.\
  Over: the form written again on each side, as a comment then had to ask the maintainer to keep the
  two alike.
- The page is built on Solid 2, and meets each case that Solid 2 has a way for by that way, the
  state and what loads from the server among them. [P8.1]\
  Intent: a developer who knows Solid 2 reads and changes the page by what they know, and Solid
  holds the cases that a hand-written way had to check, such as an answer that comes after a newer
  one was asked for.\
  Over: the hand-written ways that issue #227 names, as each did by hand what one call of Solid 2
  does.\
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
| Page | The width of each pane | Kept in Preferences. [S5] |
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
  Over: the page drawn before its record came, as it then needed a flag of whether the record had
  come, and effects that kept the address and the record in step.\
  Over: the record read at each link, as it took back each change made while the link was down.
- Page, not the form, holds what the user is writing. [P3.2]\
  Intent: the user reads another file in the middle of a comment and comes back to it.\
  Over: the form's own state, as the text then went with the form once the user opened another file.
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
  came before (issue #239).\
  Over: a chain of tests of each event's name, as it dropped an unknown name without a word.
- The page shows its words in English or Japanese, the one that the user picks or else the
  browser's, and translates the prose of a file or a diff into that language. [S4]\
  Intent: the user reads the page and the file's prose in one language.

#### Caches

spot keeps an answer that it could get again only where getting it again costs money or a wait that
the user notices. Losing either cache loses nothing of the user's.

| Cache | What it saves | When an entry goes | How large it grows | After a failure |
|---|---|---|---|---|
| Translations and names, in the browser's storage | The model's cost and wait, which S4 gives | Never by age, as a changed text, model, language, or way of asking is another entry | Until the storage is full, when the page clears them all | Nothing is kept, and the page asks again once the user turns Translate on again |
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
| A translation doesn't come, or doesn't fit | The text stays as written, with why. [S4] |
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
  Intent: the worker writes again what the user would otherwise never read.\
  Over: every post taken as arrived, as a refused message was then lost without a word (issue #325).
- What shows a file and what shows its threads fail apart, by [error boundaries in several
  areas](https://github.com/alan2207/bulletproof-react/blob/master/docs/error-handling.md). [P3.1,
  P3.2]\
  Intent: the user goes on writing beside a file that can't be read for a moment.\
  Over: one boundary around both, as a failed read of the file then took the threads away too.

#### Extension point

Strategies:

- A file kind is the one extension point: it says which files it takes, and gives only the parts of
  the file and diff views that it shows otherwise, and the views do the rest. [P8.4]\
  Intent: support for one more kind of file is one module and one line, as it was for HTML and for
  JSON.\
  Over: an extension point for a language, a model, or a source of diffs, as spot has met no need
  to add one, and a point that no one uses [costs each other
  change](https://martinfowler.com/bliki/Yagni.html). The contract holds one list of each instead.\
  Over: the list of the languages written in each part that needs it, as it then stood in three
  places (issue #325).

#### The works and what they hear

Strategies:

- The mod starts a worker of its own for each comment, a subagent in the background, given the
  comment and the review alone, and resumes it for each reply. [P2.1, P9.2]\
  Intent: a comment starts at once, whatever the main loop does, and each step reads only its
  comment and what was said on the page.\
  Over: the comment as a prompt of the main loop, as it waited behind the main loop's turns, and
  Claude Code ran no hook of a mod's own on it (issue #209).\
  Over: a fork of the main loop, as it reads the main loop's whole conversation at each step, so it
  costs more and answers later.
- The worker's agent holds what each worker must know of spot and of what the user expects of the
  page. [P4.1]\
  Intent: Claude Code makes an agent's body the subagent's system prompt, so it reaches each worker.
- `/spot:up` tells the main loop of the workers. The mod adds to the main loop's conversation, with
  no turn, each comment and reply as it takes it, each message as a worker writes it, and each
  worker's handover note. [P2.5, P9.1]\
  Intent: the main loop knows what was said on the page when the user talks in the terminal,
  neither takes a comment on again nor writes over a worker's change, and only the worker knows
  what it left open.\
  Over: the handover notes alone, as the main loop then held three lines of each work and none of
  the feedback that the user gave (issue #298).\
  Over: the main loop reading the threads once the user asks of the page, as it then knows nothing
  of the page until it thinks to ask.
- The server keeps the review, and the mod takes it from the server as it starts or resumes a
  work. The mod alone words what was said on the page for Claude Code. [P9.1, P9.2]\
  Intent: the review lies with the threads that it holds, work held behind another work on its file
  still gets the feedback given while it waited, and the main loop and each worker read the same
  words.\
  Over: the review added as the server takes the comment, as a comment that waited behind another
  work on its file then missed the feedback given meanwhile, which is the feedback that it needs
  most.
- The mod adds the review whole to the main loop's conversation, with no turn, as each of the
  session's conversations starts, or as `/spot:up` starts the server where none ran then. [P9.1]\
  Intent: only the mod hears from Claude Code that a conversation starts, and the main loop knows
  from its start the talk that each later worker is given.
- The model that the user picks on the page runs the workers, the session's by default, and the mod
  asks the server for it as it starts each worker. [P7.2]\
  Intent: where a result falls short or speed comes first, the user switches on the page, and the
  main loop keeps its own model.

### Sequences

#### S1: a comment answered and fixed beside its place

```mermaid
sequenceDiagram
  actor U as user
  participant P as page
  participant B as server
  participant M as mod
  participant W as worker
  participant L as main loop
  P->>B: asks for the keys that send in the user's prompt [P7.1]
  B-->>P: the keys [P7.1]
  U->>P: picks lines or words, or none, and writes a comment (Pick, Comment) [S1]
  P->>B: sends it by those keys (Command) [P1.1]
  alt the server can't keep it [P3.5]
    B-->>P: refuses it, and the page leaves the text where the user typed it, with why [P3.5]
  else
    B-->>P: streams the thread, once it's kept (Event, Thread) [P3.5]
  end
  M->>B: pulls it (Command) [P2.1]
  opt a work on the same file still runs [P2.2]
    Note over M: holds the comment until that work ends [P2.2]
  end
  M->>B: asks for the model picked on the page (Preferences) [P7.2]
  B-->>M: the model, or that none is picked (Preferences) [P7.2]
  M->>B: asks for the review as it stands (Review) [P9.2]
  B-->>M: the review (Review) [P9.2]
  M->>W: starts a worker in the background (Comment, Review) [P2.1, P9.2]
  M->>B: says that the comment runs (Thread) [P4.2]
  B-->>P: streams the thread (Event) [P3.1]
  W->>M: writes a first word, then its result (Message) [P4.1]
  M->>B: hands each message on (Message) [P4.1]
  opt the server can't keep it [P3.5]
    B-->>M: refuses it [P3.5]
    M-->>W: says that the message isn't in the thread, and why [P3.5]
  end
  B-->>P: streams the thread, and that the file changed (Event) [P2.4]
  P->>B: asks for the file again [P2.4]
  B-->>P: the file as it stands, and the open comment form keeps its text (File) [P2.6, P3.2]
  alt the work needs the user's choice [P2.3]
    W->>M: asks on a card, then ends (Message) [P2.3]
    U->>P: picks an option, or writes an answer [P2.3]
    P->>B: sends it as a reply (Command, Reply) [P2.3]
    M->>B: pulls it (Command) [P2.1]
    Note over M: holds the reply until its file's turn [P2.2]
    M->>B: asks what was said in other threads since the worker last heard (Review) [P9.2]
    B-->>M: that talk (Review) [P9.2]
    M->>W: resumes the worker (Reply, Review) [P9.2]
  else the work asks to use a tool [P2.3]
    M->>B: asks, and waits for the answer (Message) [P2.3]
    B-->>P: streams the card (Event) [P2.3]
    U->>P: allows or denies, unless the terminal answered first [P2.3]
    P->>B: sends the answer (Command) [P2.3]
    B-->>M: answers its request [P2.3]
  else the user stops the work, or it fails [P4.3]
    U->>P: stops the work [P4.3]
    P->>B: stops the thread's work (Thread) [P4.3]
    M->>W: stops it, or starts none [P4.3]
    M->>B: says how the work ended, and why (Thread) [P4.3]
  end
  W->>M: ends, with its handover note (Handover note) [P2.5]
  M->>L: adds the note, with no turn (Handover note) [P2.5]
  U->>P: resolves the thread [S1]
  P->>B: resolves it (Thread) [S1]
```

Strategies:

- The mod runs one work at a time on each file, in the order that its comments and replies came.
  [P2.2]\
  Intent: two works that change one file at once may write over each other's change.\
  Over: one work at a time across the repository, as spot then refused the main loop's call to
  start an agent, which Claude Code showed as an error (issue #207).
- A worker writes to its thread only by spot's tool, and the mod finds the thread by the worker that
  calls it. [P4.1]\
  Intent: each message lands in its comment's thread, in order, with nothing matched by words.\
  Over: the report that Claude Code hands on as the worker ends, as it comes once, after all the
  work.
- A worker that needs the user's choice asks it on a card by spot's tool, and ends. [P2.3]\
  Intent: a subagent can't use Claude Code's own question, and a worker that has ended holds back
  no other comment on its file.
- A permission request shows as a card in its thread. Where the terminal shows it too, the first
  answer counts. [P2.3]\
  Intent: the user answers where they work.
- Stop and Resolve end a thread's work from the moment the mod takes its comment or reply. [P4.3]\
  Intent: the user often stops a comment right after sending it, and trusts that no worker changes
  the file after that.\
  Over: stopping only a worker that Claude Code had named, as a worker still starting then went on
  to change the file (issue #242).

#### S2: the pull request's changes reviewed

```mermaid
sequenceDiagram
  actor U as user
  participant P as page
  participant B as server
  participant M as mod
  participant G as Git, GitHub
  U->>P: turns to PR [S2]
  P->>B: asks for the pull request's files [S2]
  opt the server doesn't hold the branch's pull request [P2.6]
    B->>G: asks GitHub for it [S2]
  end
  B->>G: asks Git what changed since it left its base branch [S2]
  alt no pull request, or GitHub can't be asked [S2]
    B-->>P: why not [S2]
  else
    B-->>P: each file changed, untracked ones among them (Diff) [S2]
  end
  U->>P: opens a file [S2]
  P->>B: asks for its diff [S2]
  B-->>P: the diff (Diff) [S2]
  U->>P: comments on lines of one side, or on a rendered block (Pick, Comment) [P1.1]
  P->>B: sends the comment, on the pull request, which goes on as in S1 (Command) [S2]
  loop each change of a file [P2.4]
    B-->>P: streams the change (Event) [P2.4]
    P->>B: asks for the files again, and for the open file's diff where that file changed [P2.4]
    B-->>P: the files, and the diff (Diff) [P2.6]
  end
  M->>B: says that a turn or a work ended (Session status, Thread) [S2]
  Note over B: lets go of the pull request that it held, as it may now stand otherwise [S2]
```

Strategies:

- The diff runs from where the branch left the pull request's base branch to the working tree,
  files not yet tracked included, as git on the user's machine reads it. [S2]\
  Intent: the diff starts where GitHub's Files changed starts, and a fix shows the moment Claude
  Code writes it. Neither its commit nor its push needs to come first.\
  Over: the diff that GitHub gives, as a fix would show only after its push.
- A Markdown file shows rendered with its changes marked on it, each changed word where it stands
  wherever that reads better than two copies of its block, and any other file as a unified diff.
  [S2]\
  Intent: the user reviews a Markdown file as it reads, and reads each changed word in its
  sentence.\
  Over: the unified diff alone, as it shows a Markdown file's source, not how it reads.\
  Over: a removed block and an added block for every change, as the user then found a one-word
  change only by comparing the two copies by eye.
- A comment in PR mode says that it's on the pull request. [S2]\
  Intent: Claude Code commits and pushes its fix to the pull request with no word from the user.

#### S3: an HTML file reviewed as it looks

```mermaid
sequenceDiagram
  actor U as user
  participant P as page
  participant H as HTML file, with the picker
  participant B as server
  participant O as other sites
  U->>P: opens an HTML file [S3]
  P->>B: asks for the file's address [P5.2]
  B-->>P: an address that holds a key of the file's folder [P5.2]
  P->>H: opens a sandboxed frame at it [P5.2]
  H->>B: loads the file, each start tag marked with its line, the picker first (File) [P1.2]
  H->>B: loads each file of the repository that it names (File) [S3]
  alt the file lies outside the HTML file's folder [P5.2]
    B-->>H: refuses [P5.2]
  else
    B-->>H: the file, sandboxed too (File) [P5.2]
  end
  H->>O: loads what it names there [S3]
  U->>P: turns Point on [S3]
  P->>H: turns Point on [S3]
  U->>H: clicks an element with Point on, or selects text (Pick) [S3]
  H->>P: tells what was picked, with the source that it shows (Pick) [P1.2]
  alt the file's lines changed since [P1.3]
    Note over P: says that the file changed, and opens no form [P1.3]
  else
    Note over P: opens the comment form on the lines of the nearest marked element, as in S1 [P1.2]
  end
  B-->>P: streams a change of the file, or of a file that it loaded (Event) [P3.3]
  P->>H: asks where the user is [P3.3]
  H-->>P: where the user is [P3.3]
  P->>H: opens a new frame there [P3.3]
```

Strategies:

- An HTML file, and each file that it loads from the server, goes out with a policy that sandboxes
  it with no origin of its own, and that lets only spot's page frame it. [P5.2]\
  Intent: the file works as in a browser, its styles stay off the page's, and its scripts reach
  neither the page, which holds the token, nor spot's API.\
  Over: the frame's own sandbox alone, as the file opened in a tab of its own would then run with
  the page's origin.
- An HTML file reads the repository only in its own folder and the folders under it, at an address
  that holds a key of that folder made from the token. [P5.2]\
  Intent: a script that the file loads from another site reaches only that folder, as a browser
  long kept a local HTML file to its folder.\
  Over: the whole repository, as such a script could then read any of its code.\
  Over: the token in the address, as the file's scripts read their address and could hand it on.
- The server marks each start tag with its line in the source, and puts the picker first, so a pick
  on an element that a script drew names the nearest element that the source holds. [P1.2]\
  Intent: a pick names its place in the source, and the picker hears each event before the file's
  own scripts do.
- The page finds a pick's lines in the source that the frame shows, not in the file as it now
  stands. [P1.3]\
  Intent: the comment lands on the lines that the user saw.
- A click works as in a browser, and picks only while Point is on. A selection needs no Point.
  [S3]\
  Intent: the user turns a deck's slides and follows a link as usual, and picks as with a browser's
  element picker.\
  Over: a pick on each click, as the user could then use nothing of the file that a click works.
- The page and the picker talk by messages to any origin, and each takes only the other's messages
  of the form that it knows. [P5.2]\
  Intent: the frame has no origin to name, and a message of the file's own scripts gets no more
  than the picker's would.
- A change of the file, or of a file that it loaded, shows in a new frame at the old frame's
  fragment and scroll. [P3.3]\
  Intent: a change of the file's styles or scripts shows too, and the user stays where the file
  keeps its place, such as a deck's slide in its fragment.\
  Over: code for each slide framework, as no general way brings back a slide that a deck keeps in
  its script alone.

#### S4: a file's prose read in the user's language

```mermaid
sequenceDiagram
  actor U as user
  participant P as page
  participant H as HTML file, with the picker
  participant T as browser's storage
  participant B as server
  participant M as mod
  participant K as Claude Sonnet or Claude Haiku, as picked
  U->>P: turns on Translate on a file or a diff [S4]
  opt a rendered HTML file [S4]
    P->>H: asks for the text that the frame draws [S4]
    H-->>P: each text outside code blocks, SVG, math, form fields, and the like [S4]
  end
  alt a rendered file whose prose is mostly in the page's language already [P6.1]
    Note over P: shows the file as written [P6.1]
  else
    P->>T: reads each block's translation by the picked model, and that model's names of the file (Translation, Names) [P6.1, P7.4]
    loop each passage of the blocks with no such translation, down the file, one at a time until the browser keeps such names, then a few at a time [S4]
      P->>B: sends the passage, with the names and the text around it that the picked model takes (Command, File, Names) [S4]
      M->>B: pulls it (Command) [S4]
      M->>K: asks for one completion, with no tools (Command, File, Names) [P5.3, P7.4]
      K-->>M: the prose in the page's language, and the name of each thing that had none, or why not (Translation, Names) [S4]
      M->>B: answers with it (Translation, Names) [S4]
      B-->>P: streams the answer (Event, Translation, Names) [S4]
      alt a translation came in its shape [S4]
        P->>T: keeps it as the model's that wrote it, with each new name (Translation, Names) [P6.1]
      else none came, it breaks its shape, or it leaves out a block [S4]
        Note over P: leaves the text as written, says why, and asks again once the user turns Translate on again [S4]
      end
    end
    opt a rendered HTML file [S4]
      P->>H: hands each translation, with the text that it replaces (Translation) [S4]
      Note over H: puts it in its text's place, or leaves the text as written where its elements differ [P1.2]
    end
  end
  U->>P: picks a translated part, or selects its words (Pick) [P1.2]
  Note over P: the comment names the same lines, and a JSON part's path, as on the file as written, and goes on as in S1 [P1.2]
  opt the user wants the other model's translation [P7.4]
    U->>P: picks Claude Sonnet or Claude Haiku beside Translate [P7.4]
    P->>B: has it keep the pick (Preferences) [P7.4]
    Note over P: while Translate is on, goes on from the picked model's translations that the browser keeps, as above [P6.1]
  end
```

Strategies:

- The user picks Claude Sonnet or Claude Haiku beside Translate, before they turn it on. The pick
  holds for every file, apart from the workers' model, and is Sonnet until they pick. [P7.4]\
  Intent: the user weighs how a translation reads and how soon it comes against what it costs, and
  knows which model they're about to spend on.\
  Over: every translation by Sonnet, as this whole document cost about $0.41 by it and $0.13 by
  Haiku, in one trial of each on 2026-12-23.\
  Over: every translation by Haiku, as its first passage then came after 132 seconds and its last
  after 234, where Sonnet's came after 16 and at most 71, and some of its sentences read
  unnaturally.\
  Over: the workers' model for both, as a user who takes Haiku for a cheap translation would then
  have it make their fixes too.
- The mod asks the picked model in one completion with no tools, on Claude Code's own credentials,
  as soon as it takes the command. [P5.3, S4]\
  Intent: the translation comes soon, even while a turn runs, and stays out of the session's
  conversation.\
  Over: a subagent, as it starts later, costs more, and shows in the conversation.\
  Over: the browser's own translator, as the user found that it read poorly.
- Sonnet translates at low effort, and Haiku thinks before it answers, at high effort. [P7.4, S4]\
  Intent: the user understands either translation at the first read, for the least wait and cost
  that gives it.\
  Over: the default effort for Sonnet, as this document's opening then took 40 seconds in place of
  19 and cost more than twice as much, where low effort already read naturally.\
  Over: a lower effort for Haiku, as it then read stiffer or dropped words, on 2026-12-23.\
  Over: a second pass by Haiku over its own draft, as it added a wait for a text that read hardly
  better.
- A file opens as written. Once the user turns on Translate, which shows it until the last
  translation comes, only the blocks that the picked model hasn't translated go to it, and after a
  change of the file only those whose text changed. [P6.1]\
  Intent: a file that the user never translates costs nothing, and after a fix the rest of the page
  reads as they read it before.\
  Over: translating each file as it opens, as the user then couldn't read it as written.
- The blocks go in passages, each of blocks that follow one another down the file. Sonnet gets each
  with the file's title, the headings that it lies under, and the blocks around it, and Haiku with
  the whole file. [S4]\
  Intent: each sentence follows from the ones before it and says who does what, and the top of the
  file reads first.\
  Over: each block alone, as nothing then tells what a word such as "it" stands for (issue #314).\
  Over: the whole file in one request, as its first seventh alone took 19 seconds for this
  document.\
  Over: the whole file with each passage for Sonnet too, as one changed paragraph then cost about
  five times as much, where the text around it already read naturally.\
  Over: a part of the file alone for Haiku, as it then left sentences hard to make sense of.
- One thing keeps one name by the file's names, which each model gives for its own translations.
  Until the browser keeps them, one short passage goes at a time, with the whole file. The others
  then go with the names, a few side by side, and add only a name that's missing. Where a file
  holds fewer than half of the things that its kept names name, the page asks for new ones. [S4]\
  Intent: passages translated side by side, or again after a change, call each thing what the user
  has read it called. Pages of several repositories share the browser's storage, so kept names may
  be of another file at the same path.\
  Over: the passages with no names, as Sonnet then called a pick by three names in one trial of
  this document.\
  Over: each passage after the one before it, with all translated so far, as the user would wait for
  all that comes before the part that they want to read.
- A rendered Markdown file or diff sends only its prose, each paragraph, heading, and table cell a
  block of its own. A cell with no prose, such as a number or code alone, stays as written. [P1.2,
  P6.1, S4]\
  Intent: code, diagrams, formulas, raw HTML, and a table's shape stay as the file holds them, and a
  comment on a block names the lines that it comes from.
- A rendered HTML file sends the text that its frame draws, but for code blocks, SVG, math, form
  fields, and the like. The picker puts each translation in its text's place, and leaves as written
  a text whose translation leaves out, adds, or renames an element. [P1.2, P5.2, S4]\
  Intent: what the file's scripts draw reads in the page's language too, and a pick names the same
  lines as on the file as written.\
  Over: the translated source loaded in the frame, as a file that the page handed it would break the
  sandbox that keeps the file's scripts from the page.
- Every other view of a file, and every unified diff but one too large to come with both sides
  whole, sends its source in runs of whole lines, each run a block, whatever its language. A run
  ends at a blank line, and a long one before its least indented line. [P1.2, P6.1, S4]\
  Intent: the user reads the prose of a file of any kind where it shows, and an edit sends again
  only the runs that it touches.\
  Over: the file left as written where its letters are mostly in the page's language, as an English
  code file's Japanese comments then never translated on an English page.
- For a run, the model gives only the prose that it translated, each piece with its line's number
  and its words as written, and the page puts each in its place in the line. A piece that has no
  one such place leaves its line as written. [P1.2, S4]\
  Intent: the keys, quotes, and code of a line never pass through the model's reply, so a slip
  can't break them.\
  Over: all the run's lines, or each translated line whole, as Haiku then broke 4 of the 8 runs that
  held prose in one JSON file, and 7 of 99 in three translations of another, on 2026-12-22.
- A unified diff translates the file on each of its sides, takes its changes from the files as
  written, and draws each line from its side's translation. A run of a JSON file whose translated
  lines read with other paths stays as written, and the page says why. [P1.1, P1.2, S4]\
  Intent: a comment on a translation names the line, the side, or the JSON path that the user meant.
- The browser keeps each translation and each file's names. What failed isn't kept, and goes again
  once the user turns Translate on again. A run with a line left as written goes again once the
  user opens the page anew. [P6.1]\
  Intent: a translation rests on the file and the language, not on the review, so it needs no route
  of the server, and the user tries again without losing what they're writing to a reload.

#### S5: the review stopped and picked up later

```mermaid
sequenceDiagram
  actor U as user
  participant D as /spot:up, /spot:dn
  participant M as mod
  participant B as server
  participant P as page
  participant L as main loop
  U->>D: /spot:dn [S5]
  D->>M: stops the server [S5]
  M->>B: stops it [S5]
  U->>D: /spot:up, in this session or a later one [S5]
  D->>M: starts the server [S5]
  alt the session was resumed [P3.4]
    M->>B: starts it on the same address, with the same token (Message) [P3.4]
  else
    M->>B: starts it with a new token, and what it kept of the works (Message) [P3.4]
  end
  opt the conversation started while no server ran [P9.1]
    M->>B: asks for the review as it stands (Review) [P9.1]
    B-->>M: the review (Review) [P9.1]
    M->>L: adds it, with no turn (Review) [P9.1]
  end
  M-->>D: the page's address [S5]
  D-->>U: the page's address [S5]
  U->>P: opens it, or keeps the page left open [S5]
  P->>B: follows the server's events [S5]
  B-->>P: what the page starts from (Event, Thread, View, Preferences, Session status) [P3.4]
  opt a link again after the page lost it [P3.4]
    P->>B: sends what it holds of the view and the preferences (View, Preferences) [P3.4]
    P->>B: asks again for what it shows [P2.4]
    B-->>P: what it shows, as it stands (File, Diff) [P2.4]
  end
```

Strategies:

- While no server runs, the mod keeps what the works say and how they end, and hands the next
  server the works that still run. [P3.4]\
  Intent: a work goes on across `/spot:dn` and `/spot:up`, and the page shows what it wrote and
  how it ended, so the user doesn't send the comment again.\
  Over: failing each work that the last server left under way, as a work that succeeded then showed
  as failed.
- A resumed session starts the server again on the same address, with the same token. [P3.4]\
  Intent: a page left open links to it again.

#### S6: the code kept from others

```mermaid
sequenceDiagram
  participant X as someone else, or another site
  participant B as server
  participant H as HTML file, with the picker
  participant P as page
  X->>B: sends a request to spot's API, or for a file by a shown HTML file's address [S6]
  alt from another machine [P5.1]
    Note over B: never gets it, as it listens on loopback, or behind a port published to it [P5.1]
  else without the API's token or the HTML file's key, at another host, or from another site [P5.1]
    B-->>X: refuses it [P5.1]
  end
  H->>B: sends a request to spot's API [S6]
  B-->>H: refuses it, as the frame holds no token [P5.2]
  H->>P: sends a message of the picker's form [P5.2]
  Note over P: opens at most the comment form, or, while Translate is on, translates the text that it hands [P5.2]
```

#### S7: each piece of feedback followed in later answers

```mermaid
sequenceDiagram
  actor U as user
  participant P as page
  participant B as server
  participant M as mod
  participant W as worker
  U->>P: gives feedback in a thread's comment or reply, as in S1 (Comment, Reply) [S7]
  P->>B: sends it (Command) [S7]
  U->>P: resolves the thread [S1]
  P->>B: resolves it (Thread) [S1]
  U->>P: writes a comment on other lines (Pick, Comment) [S7]
  P->>B: sends it (Command) [P1.1]
  M->>B: pulls it (Command) [P2.1]
  opt a work on the same file still runs [P2.2]
    Note over M: holds the comment until that work ends, as in S1 [P2.2]
    U->>P: gives more feedback meanwhile, in any thread (Comment, Reply) [S7]
    P->>B: sends it (Command) [S7]
  end
  M->>B: asks for the review as it stands (Review) [P9.2]
  B-->>M: the review, each thread with its file and lines (Review) [P9.2]
  M->>W: starts a worker with the comment and the review alone (Comment, Review) [P9.2]
  Note over W: follows the feedback in the review, and goes on as in S1 [S7]
  opt the user replies in a thread whose worker took its comment earlier [P9.2]
    P->>B: sends the reply (Command) [S7]
    M->>B: pulls it (Command) [P2.1]
    Note over M: holds the reply until its file's turn, as in S1 [P2.2]
    M->>B: asks what was said in other threads since its worker last heard (Review) [P9.2]
    B-->>M: that talk (Review) [P9.2]
    M->>W: resumes the thread's worker with the reply and that talk (Reply, Review) [P9.2]
  end
```

```mermaid
sequenceDiagram
  actor U as user
  participant C as Claude Code
  participant M as mod
  participant B as server
  participant L as main loop
  U->>C: clears, resumes, or compacts the conversation, or starts a new session [P9.3]
  C->>M: says that a conversation starts, and how [P9.1]
  alt a compaction [P9.1]
    Note over L: holds Claude Code's summary of what the mod added [P9.1]
  else no server runs [P9.1]
    Note over M: adds the review as /spot:up starts the server, as in S5 [P9.1]
  else a cleared conversation, a new session, or a resumed one [P9.1]
    M->>B: asks for the review as it stands (Review) [P9.1]
    B-->>M: the review (Review) [P9.1]
    M->>L: adds it, with no turn (Review) [P9.1]
  end
```

Strategies:

- The review goes whole with each comment: each thread with its file and lines, and its talk in
  the order said, the threads in the order they opened. [P9.2]\
  Intent: a worker reads each piece of feedback with the talk that led to it, and the talk of one
  review is small enough to send whole.\
  Over: a summary of the feedback, as it spends a model's call on each comment and may drop the
  very feedback that the comment needs.\
  Over: a worker that reads the earlier threads itself, as it then chooses what to read and misses
  feedback that it didn't look for.
- A reply brings its worker only what was said in other threads since that worker last heard from
  the page. [P9.2]\
  Intent: feedback given in another thread while a worker's talk goes on reaches it too, and
  nothing reaches a worker twice.
- A compaction leaves the main loop Claude Code's summary of what the mod added, and the mod adds
  nothing again, while the server still gives each worker the review whole. [P9.1, P9.2]\
  Intent: the workers, which follow the feedback, read it word for word, and the main loop's
  conversation, which a long review fills, starts after a compaction with room for the user's talk.\
  Over: the review added again whole after each compaction, as the talk that filled the
  conversation would then fill it again at once.

#### S8: what was said on the page known in the terminal

```mermaid
sequenceDiagram
  actor U as user
  participant P as page
  participant B as server
  participant M as mod
  participant W as worker
  participant L as main loop
  U->>P: sends a comment or a reply, as in S1 (Comment, Reply) [S8]
  P->>B: sends it (Command) [S8]
  M->>B: pulls it (Command) [P2.1]
  M->>L: adds it, with its file and lines, with no turn (Comment, Reply) [P9.1]
  M->>W: starts or resumes the worker, as in S1 (Comment, Reply, Review) [P2.1]
  W->>M: writes in its thread (Message) [P4.1]
  M->>L: adds it, with its thread's file and lines, with no turn (Message) [P9.1]
  W->>M: ends, with its handover note (Handover note) [P2.5]
  M->>L: adds the note, with no turn (Handover note) [P2.5]
  U->>L: asks in the terminal about what was said on the page [S8]
  L-->>U: answers from what the mod added, or Claude Code's summary of it after a compaction, and from the files and the Git log [S8, P9.1]
```

#### S9: a JSON file read as a document

```mermaid
sequenceDiagram
  actor U as user
  participant P as page
  participant B as server
  U->>P: opens a JSON file [S9]
  P->>B: asks for the file [S9]
  B-->>P: the file as it stands (File) [P2.6]
  Note over P: draws the file as a document, each part with its path in the JSON and its lines [S9]
  U->>P: picks a part [S9]
  Note over P: opens the comment form on the part's lines and path, as in S1 [P1.2]
```

Strategies:

- A JSON file shows by the shape of its values, as headings, name–value pairs, tables, lists, and
  paragraphs, and shows at any depth, to the eye and to a screen reader, which name holds which.
  [S9]\
  Intent: the user reads what the file says, whatever its shape.\
  Over: a tree of keys that folds open, as it still shows the file's structure, not what it says.
- A `.json` file that doesn't parse as strict JSON, such as a `tsconfig.json` with comments, shows
  as code. [S9]\
  Intent: no file shows worse than it did before spot drew JSON files as documents.\
  Over: a looser parse that draws it as a document too, as it takes more than the JSON that the
  user asked for.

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
  takes a request to its API only with the token, and a shown HTML file's read only with its
  folder's key, each only at the host that `/spot:up` gave and from no other site. The page itself
  opens without either, as it holds nothing of the user's until it asks the API. [P5.1]\
  Intent: a browser never sends what follows `#`, and sends a header only with the page's own
  requests.\
  Over: a query string, as it goes with every request and into logs.\
  Over: a cookie, as the browser sends it with requests that other sites start.
- The server listens on the loopback address. Inside a Docker Sandbox, it listens on every address,
  and where the user sets an address in Claude Code's environment, it listens on that one.
  [P5.1, P7.3]\
  Intent: only a port published to a sandbox's host needs every address, and spot learns that it
  runs in a sandbox from the environment, with no word from the user.\
  Over: an option in the plugin's manifest, as Claude Code asks for it at each install.
- The server listens on the first free port of a fixed range, and on a port that the system gives
  only where the whole range is in use. [P7.3]\
  Intent: the user publishes the range to a sandbox's host once, then opens each page that they run
  there with no other command.\
  Over: one port, as each page after the first would need its own publishing.
- The server keeps the review, with its threads, and the view in `.spot/` at the working tree's
  top, which ignores itself in git, and the preferences in spot's data folder. [P3.4, P9.3]\
  Intent: the review and the view belong to one working tree, the review outlives a stop of spot,
  a cleared conversation, and the session's end, the preferences hold alike in every repository,
  and the user's own `.gitignore` stays untouched.\
  Over: a database, as one review is small enough to write whole at each change.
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
│   ├── layouts/             Page, around what it shows
│   ├── routes/              Page, by what the address names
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
│   ├── state/               what App and Page make their state by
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
| What the page holds and for how long, and how it asks for and keeps translations | `src/state/` |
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
  `src/features/`, `src/elements/`. Only App and Page import `src/state/` and `src/api/`, which
  export functions that make a state or a client, never one already made. [P8.2, P8.6]\
  Intent: the linter holds each layer to its bounds by its folder.
- `features/file/` and `features/diff/` import neither the other. Each file kind's code lies in
  `features/kinds/<kind>/`, which imports no other kind and no view, and the views reach a kind
  only through `features/kinds/registry.ts`. What the views and the kinds share lies in
  `features/sheet/`. The linter refuses each import that crosses a kind's bounds. [P8.4]\
  Intent: a developer changes how a file shows, or how its diff shows, without reading the other,
  and a contributor adds or changes a kind with its folder and its line in the registry alone.\
  Over: `features/diff/` importing `features/file/`, as a change of a file's view then reached the
  diff unseen.\
  Over: what both show in `elements/`, as it knows of the threads, and a UI component knows nothing
  of spot.

## Test strategy

| Check | Test target | Kind | When | Exit criteria or measure |
|---|---|---|---|---|
| Lint | Parts | Quality | During the work | 0 findings. |
| Static analysis | Parts | Quality | During the work | 0 findings. |
| Complexity analysis | Parts | Quality | During the work | Each limit at the default of the tool that checks it. |
| Unit testing | Parts | Quality | During the work | Every case passes, those of the real mod joined to the real server among them. |
| Code coverage | Parts | Quality | During the work | 100% statement (C0) and branch (C1) coverage of the server, the mod, and the page's modules that draw nothing, as the user checks on the page what it draws. |
| Data compatibility testing | Parts | Quality | During the work | The server reads, without loss, each kind of record that each earlier version kept in `.spot/` or in spot's data folder. |
| Security testing | Architecture | Quality | During the work | Each request that S6 names is refused. |
| Contract testing | Architecture | Quality | Apart from the work | For each recorded step of Claude Code, GitHub's command-line tool, and the browser, the real thing gives the same result as the double. |
| Scenario testing | Product | Quality | During the work, as each case replays a recorded run of the workers in minutes; and at stages, the user's E2E run in each work that changes a prompt, as only that run checks the prompts | Every case passes, and the user's E2E run of a real review reaches its result with no stop that a fault caused: a later comment's worker follows the feedback of an earlier thread, the terminal's session answers what was said on the page, and the user understands a file translated by each model at the first read. |
| Installation testing | Product | Quality | At stages | The README's commands install spot on a fresh system, and `/spot:up` opens the page. |
| Configuration testing | Product | Quality | During the work, as each setting is a case that runs in seconds | Every case passes inside a Docker Sandbox, outside one, and at an address that the user sets. |
| Conformance and compliance testing | Product | Quality | During the work | Claude Code's strict check of the plugin passes. |
