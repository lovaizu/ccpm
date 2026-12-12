# spot architecture

spot has three parts:

- A mod that runs inside Claude Code, in `plugins/spot/hooks`.
- A server that runs on Bun, in `plugins/spot/server`.
- A Solid page, built from `dev/spot/src` into `plugins/spot/dist`.

This document is for anyone, human or Claude, who maintains spot. It shows how the parts connect
and the reasons behind their shape, so that a change keeps what each choice protects.

## Components

```mermaid
flowchart LR
  subgraph CC["Claude Code session"]
    SK["/spot:up and /spot:dn skills"]
    M["Mod"]
    S["Main loop"]
    A["Workers: subagents in the background"]
  end
  B["Bun server"]
  subgraph BR["The user's browser"]
    P["Page"]
    H["HTML file in a sandboxed frame, with the picker first in it"]
    L["The browser's localStorage: each translation"]
  end
  O["Other sites, such as a content delivery network (CDN)"]
  HK["Claude Haiku, through Claude Code's own client"]
  W[".spot/ at the repository's top"]
  D["spot's data folder: the preferences and the socket"]
  SK -->|"call the tools that start and stop the server"| M
  M -->|"starts one for each comment, and sends each reply to its thread's worker, one at a time on each file"| A
  A -->|"writes to its thread by spot's tool, then ends"| M
  M -->|"adds a record of each exchange to the conversation"| S
  M -->|"starts and stops it for the session, with what the page and the mod reach it by"| B
  M -->|"over a Unix socket: takes what the page asks of the session, and gives back what comes of it"| B
  M -->|"has a block of a file's prose put into the page's language"| HK
  P -->|"with the token: sends what the user asks of the session, and what the page keeps"| B
  B -->|"events: each change that the page shows, as it comes"| P
  P -->|"shows the file, and turns Point on and off and reloads it"| H
  P <-->|"reads a block's translation before asking for it, writes each that comes"| L
  H -->|"says what the user picked or selected and where they were"| P
  H -->|"reads the file and what it loads from its folder, with no token"| B
  H -->|"loads what the file names, as a browser does"| O
  B <-->|reads at start, writes at each change| W
  B <-->|reads at start, writes at each change| D
```

Each box is a part of spot, a store of its data, or a party outside it, and each arrow says what
one does for another. A subgraph holds what runs in one place.

The mod answers for which worker works on each comment and reply, when it starts, and where each
comment stands: waiting, doing, or done. Each worker answers for its comment's work and for what
its thread says. The main loop talks with the user in the terminal and takes no part in the page's
comments. The server answers for the threads, and the page for what the user sees of them.

The page has two modes. Local shows the repository's files as they stand, and PR shows the files
that the branch's pull request changes, as their diff from where the branch left its base branch.

The page shows an HTML file as it looks, in a frame. The server answers for which files of the
repository the frame may load, and for where each element starts in the file's source. The picker is
a script that the server puts first into each HTML file that it sends. The picker answers for
telling the page what the user picked or selected and where in the file the user was. The page
answers for which source lines a pick or a selection stands for, and for when to show the file
again.

On any view of a file, the page answers for which lines a mouse selection of text names and what
text it carries. The server keeps the text with the comment's lines, and the mod gives it in the
prompt.

Where the user turns on Translate on a Markdown file or a text file whose prose is in the other of
English and Japanese, the page shows that prose in the page's language. The page answers for which
files are text, which language the file's prose is in, which of its blocks are prose, and where each
translation shows. A block's form says whether the block is Markdown or plain text. The mod answers
for what it asks Haiku of a block, and Haiku puts the block's words into the page's language. A
selection on a translation carries the translated words as the page shows them, as those are the
words that the user asks about, and the block's source lines lead Claude Code to the words as
written.

## A comment's way through the session

```mermaid
sequenceDiagram
  participant P as Page
  participant B as Bun server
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

## A question to choose, from the worker to the user's answer

```mermaid
sequenceDiagram
  participant P as Page
  participant B as Bun server
  participant M as Mod
  participant W as Worker
  W->>M: spot's tool: the question, with its options and the one it recommends, then it ends
  M->>B: the question
  B-->>P: the thread, with the card in it
  P->>B: the options picked, or an answer of the user's own, as a reply
  Note over P,W: The reply goes as any reply does, to the worker of the thread, which goes on
```

## An HTML file's pick, selection, and reload

```mermaid
sequenceDiagram
  actor U as User
  participant P as Page
  participant H as Frame of the HTML file
  participant B as Bun server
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
  Note over P,B: The comment goes on as in a comment's way through the session
  B-->>P: changed, a path that the frame shows or loaded
  P->>H: reload
  H->>P: place, the address's # and how far each scrolled element is scrolled
  P->>H: open a new frame at the address and that #, and restore how far each element was scrolled
  Note over H: The picker scrolls each element back while the file lays out, until the user acts
```

## A file's prose in the page's language

```mermaid
sequenceDiagram
  actor U as User
  participant P as Page
  participant L as Browser's localStorage
  participant B as Bun server
  participant M as Mod
  participant K as Claude Haiku
  U->>P: open a Markdown file or a text file, or switch between a file and its diff
  Note over P: the file shows as written, and no block goes to Haiku
  U->>P: turn on Translate, in the header of a Markdown file in its rendered view or rendered diff, or of a text file
  alt its prose is written in the page's language, or holds no letter
    Note over P: the file shows as written, and no block goes to Haiku
  else its prose is written in the other language
    Note over P: a text file shows by its paragraphs, on the sheet of a document
    loop each paragraph and heading of a Markdown file, or each paragraph of a text file, down the file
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
    end
  end
  U->>P: press a translated block
  Note over P,B: The comment names the block's source lines, and goes on as in a comment's way through the session
  U->>P: turn off Translate
  Note over P: the file shows as written again, and a text file shows by its lines
```

## Decisions

- **The mod starts a worker, a subagent, for each comment and reply, in the background.** Each
  comment starts as it comes, whatever the main loop is doing, and each step reads little and
  answers soon.\
  Over: each comment as a prompt of the main loop, as spot 0.3.0 submitted it. Comments then waited
  in one line behind the main loop's turns, and Claude Code 2.1.345 runs no hook of a mod's own on a
  prompt that the mod submits, so spot's note never reached the session (issue #209). Over a fork
  of the main loop too, which reads the main loop's whole conversation at each step of its work,
  so it costs more and answers later.
- **One worker at a time works on each file, and the comments on a file wait in the order they
  came.** Two workers that change one file at once may write over each other's change. Comments on
  different files, and comments on no file, start at once. The queue lies in the mod, which a test
  can run. A worker may change a file other than its comment's, and the queue holds only its
  comment's.\
  Over: one change at a time across the repository, as spot 0.3.0 held each by refusing the main
  loop's Agent call, which Claude Code showed as an error (issue #207).
- **spot's agent `worker` holds what each worker needs to know: what spot is, what the user
  expects of the page, and why, and the mod starts each worker as that agent.** Claude Code makes
  the agent's body the worker's system prompt, so it reaches every worker on every version of
  Claude Code.
- **The page's choice decides the workers' model, the session's by default, and the mod starts each
  worker after the choice in that model.** Where a worker's work falls short, or speed comes first,
  the user switches on the spot, and the main loop goes on in its own model.
- **The main loop learns from `/spot:up` what spot's workers do beside it.** The main loop then
  neither takes on a comment again nor writes over a worker's change, and answers the user's
  questions on the page from the workers' handover notes.
- **A worker writes to its thread only by spot's tool, and the mod finds the thread by the worker
  that calls it.** Each message lands in the thread of the comment that the worker works on, with
  nothing to match by words, and stays there in the order it came.\
  Over: the report that Claude Code delivers as the worker ends, which comes once, after all the
  work.
- **A worker writes the conclusion and one reason, in one to three plain sentences, in the language
  of the comment, with paths and code only where the user asks.** The user reads the thread beside
  the file that the page shows, and issue #184 found a long answer full of names hard to follow.
- **A worker gives the result as soon as the file is changed, then checks, commits, and pushes its
  change, and writes to the thread again only where that fails.** The user waits for the result,
  not for the push, and takes the result as checked unless the thread says otherwise.
- **A worker that needs the user's choice asks it on a card by spot's tool, then ends, and the
  user's pick goes as a reply.** Subagents can't use AskUserQuestion, as
  [Claude Code's documentation on subagents](https://code.claude.com/docs/en/sub-agents) says. A
  worker that ends holds nothing while the user decides, so no comment on its file waits on the
  answer.
- **Each comment shows where it stands, waiting, doing, or done, in its thread and on its folded
  row.** The user sees which comments are still to come without opening each thread.
- **Each worker ends with a handover note for the main loop, and the mod adds it to the main
  loop's conversation as it stands, with no turn.** The main loop then knows what the page said
  and what changed when the user next talks in the terminal, and its own work goes on undisturbed.
  The worker writes the note, as only it knows what it left open.
- **A permission request of a worker shows as a card in its comment's thread, the terminal's
  dialog stays open beside it where Claude Code shows one, and the first answer counts.** The user
  answers where they work, and a worker, whose request shows no dialog while a hook may still
  answer it, would otherwise wait on the terminal. The card ends once the request no longer waits,
  as when the terminal answered first, so it never asks what no longer waits.
- **The mod waits for the page's decision as the answer to its request to the server, which the
  server holds until the user decides.** Claude Code counts a hook's own waiting against a budget
  of seconds, but none of a call of the hook's that is in flight, and the user may take minutes. A
  request waits no longer than Claude Code lets one wait, and then goes to the terminal's dialog.\
  Over: the decision through the mod's pull of the page's commands, as the hook would wait on its
  own and run out its budget.
- **A worker that fails, or that the user stops, shows in its thread, and the page sends the
  comment again under its own id.** The user sees that the work stopped and why, and goes on
  without writing the comment again. As the comment keeps its own id, the thread shows one comment
  where the user sent one.
- **Stop and Resolve end a thread's work through the mod, from the moment the mod takes the
  comment or reply.** Only the mod reaches Claude Code's engine. The user often stops a comment
  right after sending it, and trusts that no worker changes the file after that. A comment or reply
  that waits on its file leaves the queue, and one whose worker the mod hasn't asked for yet gets
  none. The thread's worker stops at once, or, if it's still starting, once Claude Code gives its
  agent ID. Claude Code gives the ID once the worker has started, before its first tool call, which
  waits on the model's first answer.\
  Over: stopping only a worker whose agent ID Claude Code had given, as spot did before issue #242.
  A stop given while the worker started found no worker, and the worker went on to change the file.
- **A mouse selection of text on any view opens the comment form at once, on the lines from the
  first that it selects text of to the last, and the comment carries the selected text.** The user
  selects text on the page only to comment on it, and Claude Code answers about those words alone
  once the prompt gives them with their lines.\
  Over: leaving a drag's text to copy, as spot 0.3.0 did, where issue #203 found the user writing
  out which words of a line or a block they meant.
- **A selection that opens the form copies its text to the clipboard, and the page writes it, the
  frame's selection too, at the click that ends it.** The form takes the focus, so the keys that copy
  no longer reach the selection, and a terminal such as iTerm2 copies on selection alike. The
  user's click in the frame activates the page as well, by the HTML Standard's user activation, so
  the page writes on the picker's message in Chromium, Safari, and Firefox.\
  Over: writing in the frame, which Chromium allows a frame of another origin only by the iframe's
  `allow="clipboard-write"`, which the file's own scripts would get too.
- **A reply goes to the worker of its thread by a message, which the worker takes in the
  conversation that it ended with.** The worker goes on with what it already read and found, and
  a short reply such as "yes" answers what it last asked. The reply waits in its file's queue as a
  comment does.\
  Over: a new worker with the thread so far, which reads again each file that the first one read.
- **The token sits after `#` in the address, and the page sends it in a header.** A browser never
  sends the part after `#` in a request, so the token stays out of request lines and logs. A header
  goes only with requests that the page's own code makes. The server also takes a request only from
  what it serves: a `Host` and an `Origin` of the exact address that `/spot:up` gave, or, for a read
  of a shown HTML file's folder, the `null` origin that the file's sandbox gives it.\
  Over: a query string, which goes with every request. Over a cookie too, as the browser sends
  a cookie with requests that other sites start.
- **The mod reaches the server over a Unix socket that only the user who started the session can
  open.** The mod's side, which starts workers in the session and stops the server, stays off the
  network, even where the page listens on every address inside a Docker Sandbox.\
  Over: the mod's requests on the page's port, which anyone who reaches that port could try.
- **The server is a Bun process of its own, and the mod pulls from it.** The mod's engine can fetch
  but has nothing that listens, so the mod can't take a request from the browser or the server.
- **The server keeps the work in `.spot/` at the repository's top, and the preferences in spot's
  data folder.** The threads and the view, the mode among them, belong to one repository, so the
  next `/spot:up` there goes on where the user left off. The preferences hold in every repository
  alike. `.spot/` holds a `.gitignore` of its own.\
  Over: a line in the user's `.gitignore`, which changes the user's repository.
- **`claude --resume` starts the server again on the same address and port, with the same
  token.** A page left open links to the server again.\
  Over: a new token, which the open page would carry no longer.
- **While no server runs, the mod keeps each message, state, and ending that goes to the page, and
  passes the next server of the session the ids of the works that still run, as
  `SPOT_WORKING`.** A comment's work goes on across `/spot:dn` and `/spot:up`, and the page shows
  what the work wrote meanwhile and how it ended, so the user doesn't send the comment again. A
  work that the session lost, as by `claude --resume`, still shows as failed, as nothing runs it.\
  Over: failing each work that the last server left under way, which showed a work that succeeded
  as failed.
- **The server listens on the loopback address, and on every address only where the session's
  environment says that it runs inside a Docker Sandbox.** Only there does port publishing need
  it. To learn whether the user published the port, the server answers the mod's probe with a
  digest of the token, so the token itself goes nowhere.
- **The user sets another address as `SPOT_ADDRESS` in Claude Code's environment, and no
  port.** spot finds the address without the user, so the install asks nothing. A user whose
  environment spot misreads, as inside a Docker Sandbox or not, sets the address under `env` in a
  settings file.\
  Over: options in the manifest's `userConfig`, which Claude Code asks for at each install, even
  an option with a default.
- **Inside a Docker Sandbox, `/spot:up` gives the `sbx port publish` command only where the server
  listens on every address.** sbx forwards a published port to the sandbox's network interface, so
  a server on the sandbox's loopback never gets the connection. The host's browser reaches the port
  at the host's loopback address, and a server on one address refuses that `Host`. On any other
  address, `/spot:up` says why the host's browser can't open the page and how to set the address.\
  Over: the command on every address, as spot 0.1.0 gave it, which the user ran to no end.
- **The server listens on the first free port of 7531 to 7540, and on a free port that the system
  gives only where all ten are in use.** The user publishes the ten ports to the host of a sandbox
  once, and then opens each page that they run there at once, as of other repositories, with no
  other command. Ten ports cover the pages that a user runs at once in one sandbox. The port that
  the system gives keeps one more server from failing. The server started again by
  `claude --resume` takes the kept port alone, so a page left open links to it again.\
  Over: one port of spot's own, and a free port where another program uses it, which needs a new
  `sbx port publish` for each page after the first. Over a port that the user sets, which asks the
  user what spot can pick. Over a free port on each start too, which needs a new
  `sbx port publish` each time.
- **An HTML file shows in a frame, sandboxed by the policy that it's sent with, with its scripts
  and pop-ups allowed but no origin of its own, and only spot's page may frame it.** The file's own
  styles and scripts run, so the file shows as it looks and works as in a browser. The frame keeps
  the file's styles off the page's. With no origin of its own, what the file runs reads neither the
  page, which holds the token, nor spot's API. Each file that it loads from the server goes out
  with the same policy, so a module, a page that it opens, or the file opened in a tab of its own
  runs sandboxed too. A pop-up leaves the sandbox, so that a link to another site in a new tab
  works as in a browser.\
  Over: the frame's `sandbox` attribute alone, as the file opened at its address in a tab of its
  own would then run with the page's origin.
- **The server lets in a read of a shown HTML file's folder from the `null` origin, readable by any
  origin.** The requests that a sandboxed file makes for what it loads come from the `null` origin,
  and a browser lets the file read a module or a font only where any origin may read it. Such a
  request reads a file and changes nothing, and the API still asks for the token.
- **An HTML file loads from the repository only the files of its own folder and the folders under
  it, at an address that holds a key of that folder, made from the token.** A script that the file
  loads from another site reads only that folder, so the rest of the repository's code stays out of
  its reach, as a browser long kept a local HTML file to its folder. The only key that the file's
  scripts can read opens that folder alone. A request for a file outside the folder gets no message
  of its own in the browser, because the README already names the limit for the user.\
  Over: the whole repository, as a script from another site could then read any of its code. Over
  the token in the address too, as the file's scripts read their address and could hand it to the
  sites they load from.
- **An HTML file loads what it names from other sites, as the user's browser would, while spot's
  own page still loads its code and styles from the server alone.** An HTML file that Claude
  Code writes may take a slide framework, a Mermaid script, or a web font from a content delivery
  network, and shows as it looks only with what it takes. The isolation keeps the file from the
  page and the repository, not from the web, and the sites never get the token.
- **The server marks each start tag of an HTML file with where it starts in the source, and puts
  the picker first, after the doctype where one leads.** An element picked in the frame then names
  its place in the source. The picker hears each event before the file's own scripts do. With the
  picker after the doctype, the browser keeps the mode that the doctype sets. An element that a
  script draws, such as a node of a Mermaid diagram, carries no mark, so a pick on it names the
  nearest element that the source holds, as the source holds nothing finer.
- **The page finds a pick's lines from its marks in the source that the frame shows, read as the
  HTML standard's parser reads it, and opens no form where the file's lines are no longer that
  source.** The comment thus lands on the lines that the user saw, and the thread and the fix go as
  on lines of text.\
  Over: the marks alone, read against the file's current lines, as a trial showed a pick in a
  frame older than the file opening the form on another element's line while Claude Code edited
  the file.
- **A click works as in a browser, and only while Point in the file's header is on does it pick
  the element under it, and the file's own handlers don't get that click. A pick or Esc turns Point
  off.** The user uses what reacts to a click as usual, such as a deck's slides or a link, and
  picks as with a browser's element picker.\
  Over: a pick on each click, as the user could then neither turn a slide nor use a link or a
  button of the file.
- **A mouse selection of text in the frame needs no Point, and only the click that ends it sends the
  selection to the page.** The click still goes on to the file's own handlers, so selecting text
  costs the user no click of the file.\
  Over: telling the page on each click while text stays selected, as a later click, such as on a
  deck's Next, would then open the form again on the old words.
- **The page and the picker talk by messages sent to any origin, and each side hears only the
  other's window and only a message of the form it knows.** The frame has no origin to name. The
  file's scripts share the frame's window with the picker, so the page takes a message of the
  picker's form from a script of the file as the picker's. Such a message opens at most the comment
  form, as a pick or a selection does, and puts its text on the clipboard as a selection does, and
  reaches nothing else outside the frame.
- **The page shows the file again in a new frame once the server reports a change to the file or
  to any file that the frame loaded from the server, at the `#` that the frame's address had, with
  each scrolled element back where it was.** A change to the file's styles or scripts shows too.
  The user stays where the file keeps its place after `#`, such as a deck's slide. While the file
  lays out, the picker keeps scrolling each element back, because a diagram that a script draws
  makes the file longer a moment after the file loads. The picker stops at the user's first act, so
  it pulls the user nowhere they didn't go.\
  Over: code for each slide framework, as no general way brings back a slide that a deck keeps in
  its script alone. Such a deck starts again at its first slide.
- **PR mode's diff runs from where the branch left the pull request's base branch to the working
  tree, read by git on the user's machine.** GitHub's Files changed starts at the same place, and a
  fix shows the moment Claude Code writes it, before its push. The base branch stands where the
  remote's stood at the last fetch, as its local branch may lag behind it.\
  Over: `gh pr diff`, which gives what GitHub holds, so a fix would show only after its push.
- **PR mode lists and diffs a file that git doesn't track yet, as Local mode lists it.** A new file
  that a fix makes shows the moment Claude Code makes it, before its commit.
- **The scripts give each path unchanged, with none of git's quoting.** The page reads each path of
  a diff as the file list gives it.\
  Over: git's quoted paths, which name a path with an unusual character otherwise than the file
  list does.
- **The page shows no diff of a binary file, nor one too large to draw at once.** A larger diff
  would make the page slow to draw.
- **A library of diffs, at a pinned version, draws the unified diff that Source and every file
  that isn't Markdown show.** It highlights with the highlighter that the page already uses, takes
  a unified patch as git gives it, and shows the unchanged lines around a change on the user's
  press, so the user reads a change in its context. The threads lie in the page's own lane beside
  their lines, as in Local mode. An update of the library may change the CSS variables and the
  kinds of lines that the page relies on. The unified diff is the least that serves the review of a
  file with no rendered view.
- **PR mode opens a Markdown file rendered with its diff on it, as Local mode opens it rendered.**
  The user reviews a Markdown file as they read it. A removed item of a list shows among the items
  of its list, as a list such as the CHANGELOG is what a pull request changes most.\
  Over: the unified diff alone, which shows a Markdown file's source, not how it reads.
- **A comment's lines lie on one side of the diff: removed lines counted in the file where the
  branch left the base branch, and added and unchanged lines in the working tree.** A line's number
  names a line only in its version of the file, and the prompt names the side, so Claude Code counts
  the lines in that version.\
  Over: a selection across both sides, which no single range of line numbers names.
- **A mouse selection of text over removed and added lines names the lines of the side that the
  drag starts on, and the prompt gives the selected text of both sides.** A line's number names a
  line only in its version of the file, so the comment's lines still lie on one side, and Claude
  Code still reads every word that the user selected.
- **A comment in PR mode says that it's on the pull request's diff, whether it names lines or the
  file alone.** Claude Code then commits and pushes its fix to the pull request, so the fix
  reaches the pull request with no word from the user beyond the talk.
- **The page keeps the mode in the address and in the view in `.spot/`.** A reload or a step back
  shows the same mode. The address that `/spot:up` gives names no mode, so the page that it opens
  takes the mode from the view, as it takes the file picked.\
  Over: the address alone, which opens each `/spot:up` in Local, though the user asked that the next
  `/spot:up` open where they left off, the mode included.
- **The page takes each thread that the server sends into its store by Solid's `reconcile`, matched
  by id, so a message that didn't change keeps the element that shows it.** A worker writes to its
  thread many times while the user reads it, and the user's selection, an image, and a diagram in a
  message already shown stay as they were.\
  Over: the thread put whole in place of the one held, as `<For>` keys each message by its object,
  so each message from a worker drew every message of the open thread anew, as issue #227 found.
- **The comment form stays the same one while it's open, and a change to the file's lines moves
  only where it lies.** Claude Code may edit the file while the user writes a comment on it, and
  the caret and the text that an input method still converts stay as the user left them.\
  Over: the form made again with its place, as each change to the file then made the form anew, its
  caret jumping to the end and the input method's text committed again, as issue #227 found.
- **The page takes Solid 2's own way for each thing that Solid 2 has one for, and writes none by
  hand.** A developer who knows Solid 2 reads and changes the page by what they know, and Solid
  holds the cases that a way written by hand had to check, such as a result that comes after the
  page asked for a newer one. Each way that issue #227 found written by hand gives way to Solid 2's
  own:

  - A value that comes later, such as an image, a code's colors, a diagram, or a formula, comes by
    `createDeferred`, in place of an effect, a signal, and a check of a stale result.
  - A setter given a function reads a signal's value as it stands, in place of a copy of the value
    kept in a variable.
  - The pull request's files, and a file's lines, its diff, and its image, each come by an async
    computation, and `refresh` loads each again where the server reports a change: the pull
    request's files on a change to any file, and the rest on a change to their file. This takes the
    place of the cache in `src/state/pullRequest.ts` and of each change counter of
    `src/state/files.ts` read inside a computation to make it load again. An HTML file's frame
    loads its file itself, so the page asks for nothing there, and the frame reloads where the
    server reports a change to a file it shows.
  - Each translation, the emoji list, and the reader of a file's YAML header come by an async
    computation of their own, in place of a request started inside a read or a memo.
  - `onSettled` waits for drawing, in place of `requestAnimationFrame` or `queueMicrotask`.

  Over: the ways written by hand, each made of what one call of Solid 2 does, which the lint of
  `eslint-plugin-solid` doesn't catch. Over the router's `query` and `revalidate` for the pull
  request's files and diffs too, as `query` is for data that a navigation loads, and these change
  as the server reports a change, with no navigation.
- **The page asks for the pull request's files no more than once at a time, and the changes that
  come during a run share the next run.** Each run asks gh over the network. A fix writes many files
  at once, and each file would otherwise start a run of its own. Solid 2's `refresh` holds this
  itself: called while the answer before is still out, and outside an action, it waits for that
  answer and then asks once for every call made meanwhile, as the doc comment of `refresh` in
  `@solidjs/signals` 2.0.4 says. So the page refreshes the pull request's files and keeps no queue
  of its own.
- **Each piece of the page's state has one holder. The page writes from that holder what the
  server or the browser keeps of the piece for a later page, and reads that record into the holder
  once, where it first needs the piece.** A developer finds each piece in one place, and no change
  reaches one copy and leaves another behind. The file picked and the mode stand in the address
  while the page is open, and the view in `.spot/` is their record for the next page, not a second
  holder. The page reads the server's record of the view and the preferences at its first `ready`
  alone. A later `ready` comes as the link stands again after `claude --resume`, whose server
  takes the same token. The record then lacks each change that the user made while the link was
  down, so the page keeps what it holds and sends both to the server again. `/spot:dn` and
  `/spot:up` give a new token, so the server refuses the page left open, and the page that the new
  address opens reads the record at its first `ready`. Five pieces had two holders in spot 0.3.0,
  and each goes to one:

  - The view and the preferences, each in a signal and in a variable that each change starts
    from: the signal alone holds each, changed by a setter given a function, as the decision on
    Solid 2's own ways says.
  - The page's language, in the preferences and in `src/i18n/language.ts`: the page's language
    holds it, and the preferences take it from there as they're kept. The words of `src/state/`
    read the language, so the language can't read the preferences without an import cycle, which
    the lint refuses.
  - The color scheme, in the preferences and in UI SDK's color scheme. UI SDK keeps it alone, as it
    holds the value that it puts on the page whatever the page does, and the preferences take it
    from there as they're kept.
  - Whether the link to the session stands, and why it ended, in `src/state/session.ts` and in
    `src/state/commands.ts`: `src/state/commands.ts` holds it, as each command waits on it, and
    `src/state/session.ts` sets it as the stream opens and ends.
  - Each translation, in the store of `src/state/translations.ts` and in the browser's
    localStorage, which the page reads at each showing of a block: the store holds each, and the
    page reads a block's kept translation into it the first time that it shows the block, as the
    localStorage holds every translation that the browser kept, of files that this page may never
    show.

  Over: two holders kept in step by hand, as spot 0.3.0 did, where each change must write both, and
  one written alone shows one value while the server keeps another. Over the record read again at
  each `ready`, as spot 0.3.0 did, which takes back each change that the user made while the link
  was down.
- **`src/state/session.ts` reads the server's events and hands each to the one state that holds
  what it says, by a table from each name of the server's own list of events to that state, in
  the form that the list gives. Each such state stands from the page's start.** The server holds
  the list, each event's name with the form of its data, beside the session's form that the page
  already takes from the server, and sends only an event of the list, in its form. A developer
  follows each event from the stream to its state in one line, and the type check finds an event
  that the server sends and no state takes, or a form that changed on one side alone. `ready`
  carries what the page starts from, so its line hands each of its parts to the state that holds
  it: the threads, the session, and the server's version at each `ready`, and the view and the
  preferences at the page's first, as the decision on one holder says. No event comes before what
  takes it: the states stand before the stream opens, and a command waits under the id that the
  page gives it before it goes, as pull request #246 made it, so its result finds it whichever
  comes first. The one event that a state drops is a result of an id that the page didn't send, as
  each page hears every page's results.\
  Over: a chain of tests of the event's name, as spot 0.3.0 did, which drops without a word an
  event whose name it doesn't hold. Over each event's name as a bare string on both sides, as spot
  0.3.0 did, which no type check holds together. Over a listener of each state on the stream too, as a listener added
  after the stream opens misses what came before it. By that same race, a result came before its
  waiter in issue #239, and the page lost it.
- **`features/file/` shows a file in Local mode and `features/diff/` a file's diff in PR mode, and
  neither imports the other: what both show lies in `features/sheet/`, which both import, and the
  page's route shows one of them by the mode.** `features/sheet/` holds the sheet that a file or
  its diff opens on, with its header and the lane of threads beside it; the rendered Markdown that
  both show, with its picks; the code's colors; and which lines and elements a pick or a mouse
  selection names. The reading of a file's kind goes to `features/sheet/` too, beside the code's
  colors that it reads, as a file's view and its diff each choose the rendered view by it. The file
  tree, which the layout shows beside the sheet in both modes, goes to `features/tree/` with its
  reading of which folders hold a file, as `features/session/` holds the parts of the header that
  the layout shows in both modes. The image of the repository that both a Markdown file and a
  thread's message show goes to `src/elements/`, beside the Markdown that shows it, so
  `features/feedback/`, which the sheet shows, imports nothing of `features/file/`. A developer
  changes how a file shows, or how a diff shows, without reading the other, and finds what both
  show in one place, as the features depend one way: `features/file/` and `features/diff/` on `features/sheet/`, and it on
  `features/feedback/`.\
  Over: `features/diff/` importing `features/file/`, with what both show left there, as a change to
  a file's view would then reach the diff unseen, and its developer would read the diff to change
  the file. Over what both show in `src/elements/` too, as the sheet shows the lane of threads and
  the comment form of `features/feedback/`, and the lint keeps `src/elements/` from importing a
  feature. Over the file tree in `features/file/`, as the layout would then reach into Local mode's
  feature to show PR mode, and in `features/sheet/`, as no sheet shows it.
- **The mod asks Haiku to translate a file's prose in one completion with no tools, on Claude Code's
  own credentials.** The call starts sooner and costs less than a
  subagent, and shows neither in the session's conversation nor in its list of agents, so the
  user's talk with Claude Code holds none of it. The file's text goes only to Claude Code, which
  already holds the user's work. Each call counts toward the session's cost, which spot's README
  states for the user.\
  Over: a subagent, which starts later, costs more, and shows in the conversation and the list of
  agents. Over the browser's own translator too, whose result the user found reading poorly.
- **The mod asks Haiku for a translation on taking the command, even while a turn runs.** A
  completion isn't a prompt of the session, so it waits for no turn, and the file reads in the
  page's language while Claude Code is still busy with a turn.
- **Each file opens as written, and its prose goes to Haiku only once the user turns on Translate
  in the file's header.** The user sometimes reviews a file by its words as written, and a file
  that they never translate costs nothing. A text file's diff has no Translate, as no one has asked
  to translate one.\
  Over: translating each file in the other language as it opens, which left the user no way to read
  a rendered file as written.
- **The page takes a file as Markdown or HTML by its extension, as code where it colors the file's
  language, and as text otherwise, such as a `.txt` or `.log` file or one with no extension.** The
  one choice decides both whether the page colors a file and whether its prose translates. A file
  colored as code stays as written. Each file in plain ink, which the user reads as text, has
  Translate. So a file in a language whose grammar the page doesn't carry counts as text too.\
  Over: `.txt` files alone, which left a `.log` file and a file with no extension as written, though
  the user reads them as text.
- **Only prose goes to Haiku: each paragraph and heading of a Markdown file, and each paragraph of
  a text file, between its blank lines.** Code, diagrams, formulas, tables, and raw HTML stay
  as written, as do code files, HTML files, and the Source view, so what the user reviews of them is
  exactly what the file holds. Each block goes alone, and its translation shows in place of its
  words within the element of the block, so a comment on it names the source lines that the block
  comes from, and Claude Code finds what the user read. While Translate is on, a text file shows by
  its paragraphs, as Haiku takes a paragraph whole.
- **The page judges the language of a file over all its prose, counting each Japanese character
  as much as an English word, and sends no block of a file written in the page's language.** A
  sentence in Japanese holds about as many characters as the same sentence in English holds words.
  So a word of the other language among the prose doesn't change the file's language, and a file
  that the user already reads costs nothing.
- **The page asks Haiku for a few blocks at a time, in the order that the file reads.** The top
  of the file reads in the page's language first, and a long file sends no burst of requests that
  the API's rate limit turns away.
- **The browser's localStorage keeps each translation, by the page's language, the block's form,
  and the block's text, beyond the page's life.** A translation is the page's alone: the page asks
  for it and reads it, and it rests on the block's text and the page's language, not on the work
  that `.spot/` keeps. So the browser keeps it with no route of the server and no file of its own.
  Each block goes to Haiku once in each language, and a file opened again, or edited by Claude
  Code, sends only the blocks whose text Haiku hasn't translated yet. Where the browser's storage
  for the page is full, the page clears the translations that it kept, as a block read again only
  goes to Haiku once more.
- **A block whose translation fails stays as written, and a notice gives the reason, once for each
  reason.** The file still reads whole. When the link to the session ends, every waiting block
  fails for that one reason, so one notice says it.

## Related documents

- [DESIGN.md](DESIGN.md): the page's look.
- [README.md](README.md): how to build the page.
- [spot's README](../../plugins/spot/README.md): how to install and use spot.
