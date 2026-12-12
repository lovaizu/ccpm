# spot architecture

spot has three parts: a mod that runs inside Claude Code, a server that runs on Bun, and a Solid
page. [Directory structure](#directory-structure) shows where each lies.

This document is for anyone, human or Claude, who maintains spot. It shows how the parts connect
and the reasons behind their shape, so that a change keeps what each choice protects.

## Solution strategy

### Components

Each part of spot answers for one share of the work. The first figure shows the parts in the
Claude Code session, and the second the parts in the user's browser. The server stands in both.

![spot's components in the Claude Code session](images/components-session.svg)

![spot's components in the user's browser](images/components-browser.svg)

In the figures, a gray box is a part of spot, a yellow box a store of its data, and a dashed box a
party outside spot. Each arrow says what one does for another, and a frame holds what runs in one
place.

- `/spot:up` and `/spot:dn` (skill)\
  Have the mod start the server and stop it.
- mod (mod)\
  Answers for which worker works on each comment and reply, when the worker starts, and where each
  comment stands: waiting, doing, or done. The mod also answers for what it asks Haiku of a block.
- worker (subagent, in the background)\
  Answers for its comment's work and for what its thread says.
- main loop (Claude Code)\
  Talks with the user in the terminal, and takes no part in the page's comments.
- server (Bun server)\
  Answers for the threads, for which files of the repository an HTML file's frame may load, and for
  where each element starts in an HTML file's source.
- page (Solid page)\
  Answers for what the user sees of the threads. The page shows the repository in one of two
  modes. Local shows the repository's files as they stand. PR shows the files that the branch's
  pull request changes, as their diff from where the branch left its base branch.
- picker (script)\
  Tells the page what the user picked or selected in an HTML file, and where in the file the user
  was. The server puts the picker first into each HTML file that it sends.

Strategies:

- spot's agent `worker` holds what each worker needs to know: what spot is, what the user expects
  of the page, and why. The mod starts each worker as that agent.\
  Intent: Claude Code makes the agent's body the worker's system prompt, so it reaches every worker
  on every version of Claude Code.
- The page's choice decides the workers' model, the session's by default. The mod starts each
  worker after the choice in that model.\
  Intent: where a worker's work falls short, or speed comes first, the user switches on the spot,
  and the main loop goes on in its own model.
- The main loop learns from `/spot:up` what spot's workers do beside it.\
  Intent: the main loop neither takes on a comment again nor writes over a worker's change, and
  answers the user's questions on the page from the workers' handover notes.
- A permission request of a worker shows as a card in its comment's thread. Where Claude Code shows
  the terminal's dialog, the dialog stays open beside the card, and the first answer counts. The
  card ends once the request no longer waits, as when the terminal answered first.\
  Intent: the user answers where they work, and the card never asks what no longer waits. A
  worker's request shows no dialog while a hook may still answer it, so the worker would otherwise
  wait on the terminal.
- The mod waits for the page's decision as the answer to its request to the server, and the server
  holds the request until the user decides. A request waits no longer than Claude Code lets one
  wait, and then goes to the terminal's dialog.\
  Intent: the user may take minutes. Claude Code counts a hook's own waiting against a budget of
  seconds, but counts none of a call of the hook's that is in flight.\
  Over: the decision through the mod's pull of the page's commands, as the hook would wait on its
  own and run out its budget.
- PR mode's diff runs from where the branch left the pull request's base branch to the working
  tree, and git on the user's machine reads it. The base branch stands where the remote's stood at
  the last fetch, as its local branch may lag behind it.\
  Intent: the diff starts where GitHub's Files changed starts, and a fix shows the moment Claude
  Code writes it, before its push.\
  Over: `gh pr diff`, as it gives what GitHub holds, so a fix would show only after its push.
- PR mode lists and diffs a file that git doesn't track yet, as Local mode lists it.\
  Intent: a new file that a fix makes shows the moment Claude Code makes it, before its commit.
- The scripts give each path unchanged, with none of git's quoting.\
  Intent: the page reads each path of a diff as the file list gives it.\
  Over: git's quoted paths, as they name a path with an unusual character otherwise than the file
  list does.
- The page shows no diff of a binary file, and none too large to draw at once.\
  Intent: a larger diff would make the page slow to draw.
- A library of diffs, at a pinned version, draws the unified diff that Source and every file that
  isn't Markdown show. The library highlights with the highlighter that the page already uses,
  takes a unified patch as git gives it, and shows the unchanged lines around a change on the
  user's press. The threads lie in the page's own lane beside their lines, as in Local mode. An
  update of the library may change the CSS variables and the kinds of lines that the page relies
  on.\
  Intent: the user reads a change in its context, with the least that serves the review of a file
  with no rendered view.
- PR mode opens a Markdown file rendered with its diff on it, as Local mode opens it rendered. A
  removed item of a list shows among the items of its list.\
  Intent: the user reviews a Markdown file as they read it, and a list, such as the CHANGELOG, is
  what a pull request changes most.\
  Over: the unified diff alone, as it shows a Markdown file's source, not how the file reads.
- A comment's lines lie on one side of the diff. Removed lines count in the file where the branch
  left the base branch, and added and unchanged lines in the working tree. The prompt names the
  side.\
  Intent: a line's number names a line only in its version of the file, so Claude Code counts the
  lines in that version.\
  Over: a selection across both sides, as no single range of line numbers names it.
- A mouse selection of text over removed and added lines names the lines of the side that the drag
  starts on, and the prompt gives the selected text of both sides.\
  Intent: the comment's lines still lie on one side, and Claude Code still reads every word that
  the user selected.
- A comment in PR mode says that it's on the pull request's diff, whether it names lines or the
  file alone.\
  Intent: Claude Code commits and pushes its fix to the pull request, so the fix reaches the pull
  request with no word from the user beyond the talk.
- The page keeps the mode in the address and in the view in `.spot/`. The address that `/spot:up`
  gives names no mode, so the page that it opens takes the mode from the view, as it takes the file
  picked.\
  Intent: a reload or a step back shows the same mode.\
  Over: the address alone, as it opens each `/spot:up` in Local, though the user asked that the
  next `/spot:up` open where they left off, the mode included.
- The page takes each thread that the server sends into its store by Solid's `reconcile`, matched
  by id, so a message that didn't change keeps the element that shows it.\
  Intent: a worker writes to its thread many times while the user reads it, and the user's
  selection, an image, and a diagram in a message already shown stay as they were.\
  Over: the thread put whole in place of the one held, as `<For>` keys each message by its object,
  so each message from a worker drew every message of the open thread anew, as issue #227 found.
- The comment form stays the same one while it's open, and a change to the file's lines moves only
  where the form lies.\
  Intent: Claude Code may edit the file while the user writes a comment on it, and the caret and the
  text that an input method still converts stay as the user left them.\
  Over: the form made again with its place, as each change to the file then made the form anew,
  its caret jumping to the end and the input method's text committed again, as issue #227 found.
- The page takes Solid 2's own way for each thing that Solid 2 has one for, and writes none by
  hand. Each way that issue #227 found written by hand gives way to Solid 2's own:

  - A value that comes later, such as an image, a code's colors, a diagram, or a formula, comes by
    `createDeferred`, in place of an effect, a signal, and a check of a stale result.
  - A setter given a function reads a signal's value as it stands, in place of a copy of the value
    kept in a variable.
  - The pull request's files, and a file's lines, its diff, and its image, each come by an async
    computation. `refresh` loads each again where the server reports a change: the pull request's
    files on a change to any file, and the rest on a change to their file. This takes the place of
    the cache in `src/state/pullRequest.ts`, and of each change counter of `src/state/files.ts`
    read inside a computation to make it load again. An HTML file's frame loads its file itself, so
    the page asks for nothing there, and the frame reloads where the server reports a change to a
    file it shows.
  - Each translation, the emoji list, and the reader of a file's YAML header come by an async
    computation of their own, in place of a request started inside a read or a memo.
  - `onSettled` waits for drawing, in place of `requestAnimationFrame` or `queueMicrotask`.

  Intent: a developer who knows Solid 2 reads and changes the page by what they know, and Solid
  holds the cases that a way written by hand had to check, such as a result that comes after the
  page asked for a newer one.\
  Over: the ways written by hand, as each is made of what one call of Solid 2 does, which the lint
  of `eslint-plugin-solid` doesn't catch.\
  Over: the router's `query` and `revalidate` for the pull request's files and diffs, as `query` is
  for data that a navigation loads, and these change as the server reports a change, with no
  navigation.
- The page asks for the pull request's files no more than once at a time, and the changes that come
  during a run share the next run. Solid 2's `refresh` holds this itself, so the page refreshes the
  pull request's files and keeps no queue of its own. Called while the answer before is still out,
  and outside an action, `refresh` waits for that answer and then asks once for every call made
  meanwhile, as the doc comment of `refresh` in `@solidjs/signals` 2.0.4 says.\
  Intent: each run asks gh over the network, and a fix writes many files at once, each of which
  would otherwise start a run of its own.
- Each piece of the page's state has one holder. The page writes from that holder what the server
  or the browser keeps of the piece for a later page, and reads that record into the holder once,
  where it first needs the piece.

  The file picked and the mode stand in the address while the page is open, and the view in
  `.spot/` is their record for the next page, not a second holder. The page reads the server's
  record of the view and the preferences at its first `ready` alone. A later `ready` comes as the
  link stands again after `claude --resume`, whose server takes the same token. The record then
  lacks each change that the user made while the link was down, so the page keeps what it holds and
  sends both to the server again. `/spot:dn` and `/spot:up` give a new token, so the server refuses
  the page left open, and the page that the new address opens reads the record at its first
  `ready`.

  Five pieces had two holders in spot 0.3.0, and each goes to one:

  - The view and the preferences, each in a signal and in a variable that each change starts from:
    the signal alone holds each, changed by a setter given a function, as the strategy on Solid 2's
    own ways says.
  - The page's language, in the preferences and in `src/i18n/language.ts`: the page's language holds
    it, and the preferences take it from there as they're kept. The words of `src/state/` read the
    language, so the language can't read the preferences without an import cycle, which the lint
    refuses.
  - The color scheme, in the preferences and in UI SDK's color scheme. UI SDK keeps it alone, as UI
    SDK holds the value that it puts on the page whatever the page does, and the preferences take it
    from there as they're kept.
  - Whether the link to the session stands, and why it ended, in `src/state/session.ts` and in
    `src/state/commands.ts`: `src/state/commands.ts` holds it, as each command waits on it, and
    `src/state/session.ts` sets it as the stream opens and ends.
  - Each translation, in the store of `src/state/translations.ts` and in the browser's localStorage,
    which the page reads at each showing of a block: the store holds each, and the page reads a
    block's kept translation into it the first time that it shows the block, as the localStorage
    holds every translation that the browser kept, of files that this page may never show.

  Intent: a developer finds each piece in one place, and no change reaches one copy and leaves
  another behind.\
  Over: two holders kept in step by hand, as spot 0.3.0 did, as each change must write both, and one
  written alone shows one value while the server keeps another.\
  Over: the record read again at each `ready`, as spot 0.3.0 did, as it takes back each change that
  the user made while the link was down.
- `src/state/session.ts` reads the server's events, and hands each to the one state that holds what
  it says, by a table from each name of the server's own list of events to that state, in the form
  that the list gives. Each such state stands from the page's start.

  The server holds the list, each event's name with the form of its data, beside the session's
  form that the page already takes from the server, and sends only an event of the list, in its
  form. `ready` carries what the page starts from, so its line in the table hands each of its parts
  to the state that holds it: the threads, the session, and the server's version at each `ready`,
  and the view and the preferences at the page's first, as the strategy on one holder says. No
  event comes before what takes it: the states stand before the stream opens, and a command waits
  under the id that the page gives it before it goes, as pull request #246 made it, so its result
  finds it whichever comes first. The one event that a state drops is a result of an id that the
  page didn't send, as each page hears every page's results.

  Intent: a developer follows each event from the stream to its state in one line, and the type
  check finds an event that the server sends and no state takes, or a form that changed on one side
  alone.\
  Over: a chain of tests of the event's name, as spot 0.3.0 did, as it drops without a word an
  event whose name it doesn't hold.\
  Over: each event's name as a bare string on both sides, as spot 0.3.0 did, as no type check
  holds the two together.\
  Over: a listener of each state on the stream, as a listener added after the stream opens misses
  what came before it. By that same race, a result came before its waiter in issue #239, and the
  page lost it.

### Sequences

#### Comment on a file's lines

A comment goes from the page to a worker of its own, and the worker's messages come back to the
comment's thread.

```mermaid
sequenceDiagram
  participant P as Page
  participant B as Server
  participant M as Mod
  participant W as Worker
  participant S as Main loop
  P->>B: a comment on a file's lines or on one side of its diff, with the text selected on them where the user selected some
  M->>B: pull the page's commands
  B-->>M: the comment
  opt a worker works on the comment's file
    Note over M: The comment waits in the file's queue until the worker before it ends
  end
  M->>W: start spot's agent worker, in the background, with the comment and its file and lines
  W->>M: spot's tool: a first word on what it does, then the result once the file is changed
  Note over W: The worker checks, commits, and pushes its change, and writes to the thread only where that fails
  W->>M: it ends, with its handover note for the main loop
  M->>S: the handover note, with no turn
  M->>B: each message as it comes, and where the comment stands
  B-->>P: the thread, with each message and where the comment stands
  opt the worker fails, or the user stops it
    M->>B: how the work ended, with why it failed
    B-->>P: the thread, with the failure and a way to send the comment again
  end
```

Strategies:

- The mod starts a worker, a subagent, in the background for each comment and each reply.\
  Intent: each comment starts as it comes, whatever the main loop is doing, and each step reads
  little and answers soon.\
  Over: each comment as a prompt of the main loop, as spot 0.3.0 submitted it. Comments then waited
  in one line behind the main loop's turns, and Claude Code 2.1.345 runs no hook of a mod's own on
  a prompt that the mod submits, so spot's note never reached the session (issue #209).\
  Over: a fork of the main loop, as it reads the main loop's whole conversation at each step of its
  work, so it costs more and answers later.
- One worker at a time works on each file, and the comments on a file wait in the order they came.
  Comments on different files, and comments on no file, start at once. The queue lies in the mod,
  which a test can run. A worker may change a file other than its comment's, and the queue holds
  only its comment's file.\
  Intent: two workers that change one file at once may write over each other's change.\
  Over: one change at a time across the repository, as spot 0.3.0 held each by refusing the main
  loop's Agent call, which Claude Code showed as an error (issue #207).
- A worker writes to its thread only by spot's tool, and the mod finds the thread by the worker that
  calls the tool.\
  Intent: each message lands in the thread of the comment that the worker works on, with nothing to
  match by words, and stays there in the order it came.\
  Over: the report that Claude Code delivers as the worker ends, as it comes once, after all the
  work.
- A worker writes the conclusion and one reason, in one to three plain sentences, in the language
  of the comment, with paths and code only where the user asks.\
  Intent: the user reads the thread beside the file that the page shows, and issue #184 found a
  long answer full of names hard to follow.
- A worker gives the result as soon as the file is changed, then checks, commits, and pushes its
  change, and writes to the thread again only where that fails.\
  Intent: the user waits for the result, not for the push, and takes the result as checked unless
  the thread says otherwise.
- Each comment shows in its thread and on its folded row where it stands: waiting, doing, or done.\
  Intent: the user sees which comments are still to come without opening each thread.
- Each worker ends with a handover note for the main loop, which the worker writes. The mod adds the
  note to the main loop's conversation as it stands, with no turn.\
  Intent: the main loop knows what the page said and what changed when the user next talks in the
  terminal, and its own work goes on undisturbed. Only the worker knows what it left open.
- A worker that fails, or that the user stops, shows in its thread, and the page sends the comment
  again under its own id.\
  Intent: the user sees that the work stopped and why, and goes on without writing the comment
  again. As the comment keeps its own id, the thread shows one comment where the user sent one.
- Stop and Resolve end a thread's work through the mod, from the moment the mod takes the comment
  or reply. A comment or reply that waits on its file leaves the queue, and one whose worker the
  mod hasn't asked for yet gets none. The thread's worker stops at once, or, if it's still
  starting, once Claude Code gives its agent ID. Claude Code gives the ID once the worker has
  started, before its first tool call, which waits on the model's first answer.\
  Intent: only the mod reaches Claude Code's engine. The user often stops a comment right after
  sending it, and trusts that no worker changes the file after that.\
  Over: stopping only a worker whose agent ID Claude Code had given, as spot did before issue #242.
  A stop given while the worker started found no worker, and the worker went on to change the file.
- A mouse selection of text on any view opens the comment form at once, on the lines from the first
  that it selects text of to the last, and the comment carries the selected text. The page answers
  for which lines the selection names and what text it carries. The server keeps the text with the
  comment's lines, and the mod gives it in the prompt.\
  Intent: the user selects text on the page only to comment on it, and Claude Code answers about
  those words alone once the prompt gives them with their lines.\
  Over: leaving a drag's text to copy, as spot 0.3.0 did, as issue #203 found the user writing out
  which words of a line or a block they meant.
- A selection that opens the form copies its text to the clipboard. The page writes it, the frame's
  selection too, at the click that ends the selection. The user's click in the frame activates the
  page as well, by the HTML Standard's user activation, so the page writes on the picker's message
  in Chromium, Safari, and Firefox.\
  Intent: the form takes the focus, so the keys that copy no longer reach the selection, and a
  terminal such as iTerm2 copies on selection alike.\
  Over: writing in the frame, as Chromium allows a frame of another origin to write only by the
  iframe's `allow="clipboard-write"`, which the file's own scripts would get too.
- A reply goes to the worker of its thread by a message, which the worker takes in the conversation
  that it ended with. The reply waits in its file's queue as a comment does.\
  Intent: the worker goes on with what it already read and found, and a short reply such as "yes"
  answers what it last asked.\
  Over: a new worker with the thread so far, as it reads again each file that the first one read.

#### Ask the user to choose

A worker that needs the user's choice ends with a card in its thread, and the user's pick goes back
to it as a reply.

```mermaid
sequenceDiagram
  participant P as Page
  participant B as Server
  participant M as Mod
  participant W as Worker
  W->>M: spot's tool: the question, with its options and the one it recommends, then it ends
  M->>B: the question
  B-->>P: the thread, with the card in it
  P->>B: the options picked, or an answer of the user's own, as a reply
  Note over P,W: The reply goes as any reply does, to the worker of the thread, which goes on
```

Strategies:

- A worker that needs the user's choice asks it on a card by spot's tool, then ends, and the user's
  pick goes as a reply.\
  Intent: subagents can't use AskUserQuestion, as
  [Claude Code's documentation on subagents](https://code.claude.com/docs/en/sub-agents) says. A
  worker that ends holds nothing while the user decides, so no comment on its file waits on the
  answer.

#### Show an HTML file, and pick or select in it

The page shows an HTML file as it looks, in a frame, and a pick or a selection in the frame opens
the comment form on the file's lines. The page answers for which source lines a pick or a selection
stands for, and for when to show the file again. The first figure opens the file, the second picks
or selects in it, and the third shows it again after a change.

```mermaid
sequenceDiagram
  actor U as User
  participant P as Page
  participant H as Frame of the HTML file
  participant B as Server
  participant O as Other sites
  U->>P: open an HTML file
  P->>B: ask the file's address
  B-->>P: the file's address, which holds a key of its folder
  P->>H: open the frame at the address
  H->>B: read the file
  B-->>H: the file, sandboxed, each start tag marked with where it starts, the picker first
  H->>B: read each file of the repository that it names
  alt the file lies outside the HTML file's folder
    B-->>H: refused
  else
    B-->>H: the file, sandboxed
  end
  H->>O: read what it names from other sites
  H->>P: used, each address it loaded from the server
```

```mermaid
sequenceDiagram
  actor U as User
  participant P as Page
  participant H as Frame of the HTML file
  participant B as Server
  U->>P: press Point
  P->>H: point, on
  U->>H: click an element of the file
  H->>P: picked, the marks of the element and of each element that holds it, and the source shown
  Note over P,H: Point turns off. Esc in the page or the frame also turns it off
  alt the file's lines differ from the source shown
    Note over P: a note says the file changed, and no form opens
  else no mark starts an element of the source
    Note over P: a note says the element lies outside the source, and no form opens
  else
    Note over P: the comment form opens on the lines of the nearest marked element
  end
  U->>H: select text with the mouse, while Point is off
  H->>P: selected, the marks of the elements that hold its first and its last text, the text, the source shown, and where the click let go
  Note over P: as for a pick, but the comment form opens on the lines from the first element to the last, with the text
  Note over P,B: The comment goes on as in Comment on a file's lines
```

```mermaid
sequenceDiagram
  participant P as Page
  participant H as Frame of the HTML file
  participant B as Server
  B-->>P: changed, a path that the frame shows or loaded
  P->>H: reload
  H->>P: place, the address's # and how far each scrolled element is scrolled
  P->>H: open a new frame at the address and that #, and restore how far each element was scrolled
  Note over H: The picker scrolls each element back while the file lays out, until the user acts
```

Strategies:

- An HTML file shows in a frame, sandboxed by the policy that it's sent with, with its scripts and
  pop-ups allowed but no origin of its own, and only spot's page may frame it. Each file that it
  loads from the server goes out with the same policy, so a module, a page that it opens, or the
  file opened in a tab of its own runs sandboxed too. A pop-up leaves the sandbox.\
  Intent: the file's own styles and scripts run, so the file shows as it looks and works as in a
  browser, and a link to another site in a new tab works as in a browser. The frame keeps the
  file's styles off the page's. With no origin of its own, what the file runs reads neither the
  page, which holds the token, nor spot's API.\
  Over: the frame's `sandbox` attribute alone, as the file opened at its address in a tab of its
  own would then run with the page's origin.
- The server lets in a read of a shown HTML file's folder from the `null` origin, readable by any
  origin. Such a request reads a file and changes nothing, and the API still asks for the token.\
  Intent: the requests that a sandboxed file makes for what it loads come from the `null` origin,
  and a browser lets the file read a module or a font only where any origin may read it.
- An HTML file loads from the repository only the files of its own folder and the folders under
  it, at an address that holds a key of that folder, made from the token. A request for a file
  outside the folder gets no message of its own in the browser, because the README already names
  the limit for the user.\
  Intent: a script that the file loads from another site reads only that folder, so the rest of the
  repository's code stays out of its reach, as a browser long kept a local HTML file to its folder.
  The only key that the file's scripts can read opens that folder alone.\
  Over: the whole repository, as a script from another site could then read any of its code.\
  Over: the token in the address, as the file's scripts read their address and could hand it to
  the sites they load from.
- An HTML file loads what it names from other sites, as the user's browser would, while spot's own
  page still loads its code and styles from the server alone.\
  Intent: an HTML file that Claude Code writes may take a slide framework, a Mermaid script, or a
  web font from a content delivery network (CDN), and shows as it looks only with what it takes.
  The isolation keeps the file from the page and the repository, not from the web, and the sites
  never get the token.
- The server marks each start tag of an HTML file with where it starts in the source, and puts the
  picker first, after the doctype where one leads. An element that a script draws, such as a node of
  a Mermaid diagram, carries no mark, so a pick on it names the nearest element that the source
  holds, as the source holds nothing finer.\
  Intent: an element picked in the frame names its place in the source. The picker hears each event
  before the file's own scripts do. With the picker after the doctype, the browser keeps the mode
  that the doctype sets.
- The page finds a pick's lines from its marks in the source that the frame shows, read as the HTML
  standard's parser reads it, and opens no form where the file's lines are no longer that source.\
  Intent: the comment lands on the lines that the user saw, and the thread and the fix go as on
  lines of text.\
  Over: the marks alone, read against the file's current lines, as a trial showed a pick in a frame
  older than the file opening the form on another element's line while Claude Code edited the
  file.
- A click works as in a browser. Only while Point in the file's header is on does a click pick the
  element under it, and the file's own handlers don't get that click. A pick or Esc turns Point
  off.\
  Intent: the user uses what reacts to a click as usual, such as a deck's slides or a link, and
  picks as with a browser's element picker.\
  Over: a pick on each click, as the user could then neither turn a slide nor use a link or a
  button of the file.
- A mouse selection of text in the frame needs no Point, and only the click that ends it sends the
  selection to the page. The click still goes on to the file's own handlers.\
  Intent: selecting text costs the user no click of the file.\
  Over: telling the page on each click while text stays selected, as a later click, such as on a
  deck's Next, would then open the form again on the old words.
- The page and the picker talk by messages sent to any origin, and each side hears only the other's
  window and only a message of the form it knows. The file's scripts share the frame's window with
  the picker, so the page takes a message of the picker's form from a script of the file as the
  picker's. Such a message opens at most the comment form, as a pick or a selection does, and puts
  its text on the clipboard, as a selection does, and reaches nothing else outside the frame.\
  Intent: the frame has no origin to name.
- The page shows the file again in a new frame once the server reports a change to the file or to
  any file that the frame loaded from the server, at the `#` that the frame's address had, with each
  scrolled element back where it was. While the file lays out, the picker keeps scrolling each
  element back, and stops at the user's first act.\
  Intent: a change to the file's styles or scripts shows too, and the user stays where the file
  keeps its place after `#`, such as a deck's slide. A diagram that a script draws makes the file
  longer a moment after the file loads, and the picker pulls the user nowhere they didn't go.\
  Over: code for each slide framework, as no general way brings back a slide that a deck keeps in
  its script alone. Such a deck starts again at its first slide.

#### Show a file's prose in the page's language

Where the user turns on Translate on a Markdown file or a text file whose prose is in the other of
English and Japanese, the page shows that prose in the page's language. The page answers for which
files are text, which language the file's prose is in, which of its blocks are prose, and where
each translation shows. Claude Haiku puts a block's words into the page's language. A block's form
says whether the block is Markdown or plain text. The first figure turns Translate on and off, and
the second shows each block.

```mermaid
sequenceDiagram
  actor U as User
  participant P as Page
  participant K as Claude Haiku
  U->>P: open a Markdown file or a text file, or switch between a file and its diff
  Note over P: the file shows as written, and no block goes to Haiku
  U->>P: turn on Translate, in the header of a Markdown file in its rendered view or rendered diff, or of a text file
  alt its prose is written in the page's language, or holds no letter
    Note over P: the file shows as written, and no block goes to Haiku
  else its prose is written in the other language
    Note over P: a text file shows by its paragraphs, on the sheet of a document
    loop each paragraph and heading of a Markdown file, or each paragraph of a text file, down the file
      Note over P,K: the block shows as the next figure draws it
    end
  end
  U->>P: press a translated block
  Note over P: The comment names the block's source lines, and goes on as in Comment on a file's lines
  U->>P: turn off Translate
  Note over P: the file shows as written again, and a text file shows by its lines
```

```mermaid
sequenceDiagram
  participant P as Page
  participant L as Browser's localStorage
  participant B as Server
  participant M as Mod
  participant K as Claude Haiku
  P->>L: read the block's translation into the page's language
  alt the browser keeps it
    L-->>P: the translation
  else the browser keeps none
    Note over P: the block shows as written, and waits its turn among the few asked at once
    alt the link to the session stands until the block's result comes
      P->>B: the block to translate, the page's language, and the block's form
      M->>B: pull the page's commands
      B-->>M: the block to translate, with its id
      Note over M: The mod asks Haiku at once, even while a turn runs
      M->>K: one completion, with no tools
      K-->>M: the block in the page's language, or the reason it gives none
      M->>B: the translation, or why it gives none
      B-->>P: the result
      alt Haiku gave the translation
        P->>L: keep the translation
      else Haiku gave none
        Note over P: the block stays as written, and a notice says why, once for each reason
      end
    else the link to the session ends before the block goes or its result comes
      Note over P: The page finds the event stream ended, and fails the block itself, as no result comes. The block stays as written, and one notice says that the link ended
    end
  end
  Note over P: the translation shows in place of the block's words, in the element that names the block's source lines
```

Strategies:

- The mod asks Haiku to translate a file's prose in one completion with no tools, on Claude Code's
  own credentials. Each call counts toward the session's cost, which spot's README states for the
  user.\
  Intent: the call starts sooner and costs less than a subagent, and shows neither in the session's
  conversation nor in its list of agents, so the user's talk with Claude Code holds none of it. The
  file's text goes only to Claude Code, which already holds the user's work.\
  Over: a subagent, as it starts later, costs more, and shows in the conversation and the list of
  agents.\
  Over: the browser's own translator, as the user found its result reading poorly.
- The mod asks Haiku for a translation on taking the command, even while a turn runs.\
  Intent: a completion isn't a prompt of the session, so it waits for no turn, and the file reads in
  the page's language while Claude Code is still busy with a turn.
- Each file opens as written, and its prose goes to Haiku only once the user turns on Translate in
  the file's header. A text file's diff has no Translate, as no one has asked to translate one.\
  Intent: the user sometimes reviews a file by its words as written, and a file that they never
  translate costs nothing.\
  Over: translating each file in the other language as it opens, as it left the user no way to read
  a rendered file as written.
- The page takes a file as Markdown or HTML by its extension, as code where it colors the file's
  language, and as text otherwise, such as a `.txt` or `.log` file or one with no extension. A file
  colored as code stays as written. Each file in plain ink has Translate, so a file in a language
  whose grammar the page doesn't carry counts as text too.\
  Intent: the one choice decides both whether the page colors a file and whether its prose
  translates, and the user reads each file in plain ink as text.\
  Over: `.txt` files alone, as they left a `.log` file and a file with no extension as written,
  though the user reads them as text.
- Only prose goes to Haiku: each paragraph and heading of a Markdown file, and each paragraph of a
  text file, between its blank lines. Code, diagrams, formulas, tables, and raw HTML stay as
  written, as do code files, HTML files, and the Source view. Each block goes alone, and its
  translation shows in place of its words within the element of the block. While Translate is on,
  a text file shows by its paragraphs, as Haiku takes a paragraph whole.\
  Intent: what the user reviews of code, diagrams, and the rest is exactly what the file holds. A
  comment on a translated block names the source lines that the block comes from, and Claude Code
  finds what the user read.
- A selection on a translation carries the translated words as the page shows them, and the
  block's source lines lead Claude Code to the words as written.\
  Intent: the translated words are the words that the user asks about.
- The page judges the language of a file over all its prose, counting each Japanese character as
  much as an English word, and sends no block of a file written in the page's language.\
  Intent: a sentence in Japanese holds about as many characters as the same sentence in English
  holds words, so a word of the other language among the prose doesn't change the file's language.
  A file that the user already reads costs nothing.
- The page asks Haiku for a few blocks at a time, in the order that the file reads.\
  Intent: the top of the file reads in the page's language first, and a long file sends no burst of
  requests that the API's rate limit turns away.
- The browser's localStorage keeps each translation, by the page's language, the block's form, and
  the block's text, beyond the page's life. Where the browser's storage for the page is full, the
  page clears the translations that it kept, as a block read again only goes to Haiku once more.\
  Intent: a translation is the page's alone: the page asks for it and reads it, and it rests on the
  block's text and the page's language, not on the work that `.spot/` keeps. So the browser keeps
  it with no route of the server and no file of its own. Each block goes to Haiku once in each
  language, and a file opened again, or edited by Claude Code, sends only the blocks whose text
  Haiku hasn't translated yet.
- A block whose translation fails stays as written, and a notice gives the reason, once for each
  reason. When the link to the session ends, every waiting block fails for that one reason, so one
  notice says it.\
  Intent: the file still reads whole.

### Deployment

The mod and the server run where Claude Code runs, and the page runs in the user's browser, which
reaches the server over HTTP.

![spot's deployment](images/deployment.svg)

`/spot:up` has the mod start the server for the session, and gives the address that the page opens
at.

Strategies:

- The server is a Bun process of its own, and the mod pulls from it.\
  Intent: the mod's engine can fetch but has nothing that listens, so the mod can't take a request
  from the browser or the server.
- The mod reaches the server over a Unix socket that only the user who started the session can
  open.\
  Intent: the mod's side, which starts workers in the session and stops the server, stays off the
  network, even where the page listens on every address inside a Docker Sandbox.\
  Over: the mod's requests on the page's port, as anyone who reaches that port could try them.
- The token sits after `#` in the address, and the page sends it in a header. The server also takes
  a request only from what it serves: a `Host` and an `Origin` of the exact address that `/spot:up`
  gave, or, for a read of a shown HTML file's folder, the `null` origin that the file's sandbox
  gives it.\
  Intent: a browser never sends the part after `#` in a request, so the token stays out of request
  lines and logs. A header goes only with requests that the page's own code makes.\
  Over: a query string, as it goes with every request.\
  Over: a cookie, as the browser sends a cookie with requests that other sites start.
- The server keeps the work in `.spot/` at the repository's top, and the preferences in spot's data
  folder. `.spot/` holds a `.gitignore` of its own.\
  Intent: the threads and the view, the mode among them, belong to one repository, so the next
  `/spot:up` there goes on where the user left off. The preferences hold in every repository alike.\
  Over: a line in the user's `.gitignore`, as it changes the user's repository.
- `claude --resume` starts the server again on the same address and port, with the same token.\
  Intent: a page left open links to the server again.\
  Over: a new token, as the open page would carry it no longer.
- While no server runs, the mod keeps each message, state, and ending that goes to the page, and
  passes the next server of the session the ids of the works that still run, as `SPOT_WORKING`. A
  work that the session lost, as by `claude --resume`, still shows as failed, as nothing runs it.\
  Intent: a comment's work goes on across `/spot:dn` and `/spot:up`, and the page shows what the
  work wrote meanwhile and how it ended, so the user doesn't send the comment again.\
  Over: failing each work that the last server left under way, as it showed a work that succeeded
  as failed.
- The server listens on the loopback address, and on every address only where the session's
  environment says that it runs inside a Docker Sandbox. To learn whether the user published the
  port, the server answers the mod's probe with a digest of the token.\
  Intent: only inside a Docker Sandbox does port publishing need every address, and the token
  itself goes nowhere.
- The user sets another address as `SPOT_ADDRESS` in Claude Code's environment, and no port. A user
  whose environment spot misreads, as inside a Docker Sandbox or not, sets the address under `env`
  in a settings file.\
  Intent: spot finds the address without the user, so the install asks nothing.\
  Over: options in the manifest's `userConfig`, as Claude Code asks for them at each install, even
  an option with a default.
- Inside a Docker Sandbox, `/spot:up` gives the `sbx port publish` command only where the server
  listens on every address. On any other address, `/spot:up` says why the host's browser can't open
  the page and how to set the address.\
  Intent: sbx forwards a published port to the sandbox's network interface, so a server on the
  sandbox's loopback never gets the connection. The host's browser reaches the port at the host's
  loopback address, and a server on one address refuses that `Host`.\
  Over: the command on every address, as spot 0.1.0 gave it, as the user ran it to no end.
- The server listens on the first free port of 7531 to 7540, and on a free port that the system
  gives only where all ten are in use. The server started again by `claude --resume` takes the kept
  port alone.\
  Intent: the user publishes the ten ports to the host of a sandbox once, and then opens each page
  that they run there at once, as of other repositories, with no other command. Ten ports cover the
  pages that a user runs at once in one sandbox. The port that the system gives keeps one more
  server from failing, and a page left open links again to the kept port.\
  Over: one port of spot's own, and a free port where another program uses it, as each page after
  the first needs a new `sbx port publish`.\
  Over: a port that the user sets, as it asks the user what spot can pick.\
  Over: a free port on each start, as it needs a new `sbx port publish` each time.

### Directory structure

```text
plugins/spot/
├── hooks/         the mod, which runs inside Claude Code
├── server/        the server, which runs on Bun
└── dist/          the page, as built from dev/spot/src
dev/spot/src/      the page's source
├── elements/
├── state/
└── features/
    ├── sheet/     what a file's view and its diff both show
    ├── file/      a file in Local mode
    ├── diff/      a file's diff in PR mode
    ├── tree/      the file tree, with which folders hold a file
    ├── session/   the parts of the header that the layout shows in both modes
    └── feedback/  the lane of threads and the comment form
```

Strategies:

- `features/file/` shows a file in Local mode and `features/diff/` a file's diff in PR mode, and
  neither imports the other. What both show lies in `features/sheet/`, which both import, and the
  page's route shows one of them by the mode. The features depend one way: `features/file/` and
  `features/diff/` on `features/sheet/`, and it on `features/feedback/`.

  `features/sheet/` holds what both show:

  - The sheet that a file or its diff opens on, with its header and the lane of threads beside it.
  - The rendered Markdown that both show, with its picks.
  - The code's colors.
  - Which lines and elements a pick or a mouse selection names.
  - The reading of a file's kind, beside the code's colors that it reads, as a file's view and its
    diff each choose the rendered view by it.

  The file tree, which the layout shows beside the sheet in
  both modes, goes to `features/tree/` with its reading of which folders hold a file, as
  `features/session/` holds the parts of the header that the layout shows in both modes. The image
  of the repository that both a Markdown file and a thread's message show goes to `src/elements/`,
  beside the Markdown that shows it, so `features/feedback/`, which the sheet shows, imports nothing
  of `features/file/`.

  Intent: a developer changes how a file shows, or how a diff shows, without reading the other, and
  finds what both show in one place.\
  Over: `features/diff/` importing `features/file/`, with what both show left there, as a change to
  a file's view would then reach the diff unseen, and its developer would read the diff to change
  the file.\
  Over: what both show in `src/elements/`, as the sheet shows the lane of threads and the comment
  form of `features/feedback/`, and the lint keeps `src/elements/` from importing a feature.\
  Over: the file tree in `features/file/`, as the layout would then reach into Local mode's feature
  to show PR mode, and in `features/sheet/`, as no sheet shows it.

## Related documents

- [DESIGN.md](DESIGN.md): the page's look.
- [README.md](README.md): how to build the page.
- [spot's README](../../plugins/spot/README.md): how to install and use spot.
