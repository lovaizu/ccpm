# spot architecture

spot has three parts:

- A mod that runs inside Claude Code, in `plugins/spot/hooks`.
- A server that runs on Bun, in `plugins/spot/server`.
- A Solid page, built from `dev/spot/src` into `plugins/spot/dist`.

This document is for anyone, human or Claude, who maintains spot. It shows how the parts connect
and the reasons behind their shape, so that a change keeps what each choice protects. Each file's
header comment says what that file does.

## Components

```mermaid
flowchart LR
  subgraph CC["Claude Code session"]
    SK["/spot:up and /spot:dn skills"]
    M["Mod"]
    S["Main loop"]
    A["Background subagents"]
  end
  B["Bun server"]
  subgraph BR["The user's browser"]
    P["Page"]
    H["HTML file in a sandboxed frame, with the picker first in it"]
    L["The browser's localStorage: each translation"]
  end
  O["Other sites, such as a content delivery network (CDN)"]
  HK["Claude Haiku, through Claude Code's own client"]
  C["What the session reads of the page's comments"]
  W[".spot/ at the repository's top"]
  D["spot's data folder: the preferences and the socket"]
  SK -->|"call the tools that start and stop the server"| M
  SK -->|"has the main loop read, once the server runs"| C
  S -->|"reads: the page's facts and what the user is after"| C
  M -->|"submits each prompt of the page and each subagent's report, with the comment it works on; after a compaction or a /clear, asks it to read the page's facts again"| S
  S -->|"hands each comment's work on, naming the comment by its id, and sends a later word, naming by its id a reply that goes on with the work"| A
  M -->|"runs in the background each subagent whose call names a comment, telling it that the user waits on its report"| A
  A -->|"reports"| M
  S -->|"asks a question to choose; says which comment's work waits its turn; starts and ends each turn"| M
  M -->|"starts, with the token, the address, the port, the socket, and the data folder"| B
  M -->|"over a Unix socket: pulls the page's commands and answers, posts where each comment stands, how its work ended, and each translation"| B
  M -->|"asks for one block of a file's prose in the page's language, with the block's form"| HK
  P -->|"with the token: sends comments, replies, comments sent again, answers to a card, blocks to translate, the view, and the preferences"| B
  B -->|"events: threads, results, the session, changed files"| P
  P -->|"opens at the file's address, then turns Point on, reloads, restores"| H
  P <-->|"reads a block's translation before asking for it, writes each that comes"| L
  H -->|"says what the user picked or selected and where they were"| P
  H -->|"reads the file, and each file of its folder that it loads, with no token"| B
  H -->|"loads what the file names, as a browser does"| O
  B <-->|reads at start, writes at each change| W
  B <-->|reads at start, writes at each change| D
```

Each box is a part of spot, a store of its data, or a party outside it, and each arrow says what
one does to another, with what it hands on. A subgraph holds what runs in one place.

The mod answers for when each prompt of the page reaches the session, and which thread each turn
and subagent works for. The main loop answers for each answer and each question in a thread, and
for when each comment's work starts, and the subagents for the work. The mod posts to a thread only
the note that work failed. The server answers for the threads, and the page for how they show to
the user.

A switch in the page's header picks one of two modes. Local shows the repository's files as they
stand, and PR shows the files that the branch's pull request changes, as their diff from where the
branch left its base branch.

The page shows an HTML file as it looks, in a frame. The server sends the file sandboxed, so that
the file works as in a browser while it stays apart from the page and spot's API. The server
answers for which files of the repository the frame may load, and for where each element starts in
the file's source. The picker is a script that the server puts first into each HTML file that it
sends. The picker answers for telling the page what the user picked or selected and where in the
file the user was. The page answers for which source lines a pick or a selection stands for, and
for when to show the file again.

On any view of a file, the page answers for which lines a mouse selection of text names and what
text it carries. The server keeps the text with the comment's lines, and the mod gives it in the
prompt.

Each file opens as written. A Markdown file and a text file, which the page shows in plain ink
rather than colored as code, have Translate in their header. Where the user turns on Translate and
the file's prose is in the other of English and Japanese, the page shows that prose in the page's
language. The page answers for which files are text, which language the file's prose is in, which
of its blocks are prose, and where each translation shows. A block's form says whether the
block is Markdown or plain text. The mod answers for what it asks Haiku of a block, and Haiku puts
the block's words into the page's language. Each translation shows in the element of its block,
which still names the block's source lines, so a comment on it names the lines of the block as
written. A selection on it carries the translated words as the page shows them, as those are the
words that the user asks about, and the lines lead Claude Code to the words as written.

## A comment's way through the session

```mermaid
sequenceDiagram
  participant P as Page
  participant B as Bun server
  participant M as Mod
  participant S as Main loop
  participant A as Background subagent
  P->>B: a comment on a file's lines or on one side of its diff, with the text selected on them where the user selected some
  B-->>P: the comment's id, then its thread, taken
  M->>B: pull the page's commands
  B-->>M: the comment, with its id
  opt Claude Code is busy with a turn
    M->>B: the comment waiting
    Note over M: The comment waits in the mod until the turn ends
  end
  M->>S: submit the prompt, which names the id
  S->>M: the turn starts
  M->>B: the comment running
  alt the comment needs work
    alt no work on the same part runs before it
      S->>M: start a subagent, with the comment's id at the start of its description
      M->>A: start it, in the background
      S->>M: the turn ends, with one sentence that says what it handed on
      M->>B: the sentence that hands it on
      M->>S: submit the next prompt or report that waits
    else work on the same part runs before it
      S->>M: wait, with the comment's id
      S->>M: the turn ends, with one sentence that says the work waits
      M->>B: that sentence, as the one that hands it on, and the comment waiting its turn
      M->>S: submit the next prompt or report that waits
      Note over S: In the turn of a later prompt or report, once the work before it ends
      S->>M: start a subagent, with the comment's id at the start of its description
      M->>A: start it, in the background
      M->>B: the comment running again
    end
    opt a later comment changes this work while the subagent runs
      S->>M: in the later comment's turn, a message to the subagent, whose summary names no comment or this one
      M->>A: the message, which the subagent takes as it runs
      S->>M: the later comment's turn ends, with a short answer that points to this thread
      M->>B: that answer, in the later comment's thread
      Note over M,A: The subagent's report still answers this comment, with the change in it
    end
    opt a later reply in the thread goes on with the subagent
      S->>M: a message to the subagent, with the reply's id at the start of its summary
      alt the subagent still runs
        M->>B: the comment's work passed on, with the sentence that handed it on as its answer
        M->>A: the message, which the subagent takes as it runs
      else the subagent reported
        M->>A: the message, which wakes the subagent where it reported
      end
      Note over M,A: The subagent's next report answers the reply
    end
    A->>M: the report
    M->>S: submit the report with the comment, in a turn of its own
    S->>M: the turn ends, with the answer written from the report
  else the comment needs no work, such as thanks
    S->>M: the turn ends, with the answer
  end
  M->>B: the answer
  B-->>P: the thread, with the answer
  opt a turn or the subagent fails, or the user interrupts it
    M->>B: how the work ended, with why it failed
    B-->>P: the thread, with the failure and a way to send the comment again
    P->>B: send the comment again
    Note over P,M: The comment goes again from the top, under its own id
  end
```

## A question to choose, from the call to its answer

```mermaid
sequenceDiagram
  participant P as Page
  participant B as Bun server
  participant M as Mod
  participant D as Terminal's dialog
  participant S as Main loop
  S->>M: a call of AskUserQuestion, with its questions
  alt the turn works on no comment or reply of the page, or the server doesn't run
    M->>D: open the dialog
    D-->>M: the tool's result
    M->>S: the tool's result
  else the turn works on a comment or reply of the page
    M->>B: the comment's id and the questions
    B-->>P: the thread, with the card in it
    M->>D: open the dialog
    alt the page answers first
      P->>B: the comment's id and the answers
      M->>B: pull the page's commands
      B-->>M: the answers, with the comment's id
      M->>D: close the dialog
      M->>S: the tool's result, with the page's answers
    else the terminal answers first
      D-->>M: the tool's result, with the terminal's answers
      M->>S: the tool's result
    else the dialog closes with no answer
      D-->>M: the refusal, or the turn interrupted
      M->>S: the refusal
    end
    M->>B: how the card ended: the comment's id and the answers, or none
    B-->>P: the thread, with the card ended and its answers
  end
  opt the server starts while a card is open, as after Claude Code quit with a question waiting
    B-->>P: the thread, with the card ended and no answers
  end
  opt the page answers after the card ended
    P->>B: the answers
    B-->>P: refused, as the card ended
  end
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
  alt the file's lines differ from the source shown
    Note over P: a note says the file changed, and no form opens
  else no mark of either element starts an element of the source
    Note over P: a note says the element lies outside the source, and no form opens
  else
    Note over P: the comment form opens on the lines from the first element to the last, with the text
  end
  Note over P,B: The comment goes on as in a comment's way through the session
  B-->>P: changed, a path that the frame shows or loaded
  P->>H: reload
  H->>P: place, the address's # and how far each scrolled element is scrolled
  P->>H: open a new frame at the address and that #
  P->>H: restore, how far each element was scrolled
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
        Note over P: the block shows as written, and waits its turn, at most 8 asked at once
        alt the link to the session stands until the block's result comes
          P->>B: the block to translate, the page's language, and the block's form
          M->>B: pull the page's commands
          B-->>M: the block to translate, with its id
          Note over M: The mod asks Haiku at once, even while a turn runs
          M->>K: one completion, with no tools
          alt Haiku gives the translation
            K-->>M: the block in the page's language
            M->>B: the translation
            B-->>P: the result, with the translation
            P->>L: keep the translation
          else Haiku gives none
            K-->>M: the reason it gives none
            M->>B: why it gives none
            B-->>P: the result, with why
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

- **The main loop only talks with the user, and background subagents do each comment's work,
  questions and changes alike.** The main loop then answers each comment at once, even while work
  runs, and its conversation keeps what the user said and what the work found, not the work's
  steps. Where a comment needs no work, such as thanks, the main loop answers it itself.\
  Over: a question in a subagent and a change in the main loop, as spot 0.2.0 ran them. Each
  comment then waited behind each change.
- **Each answer and each question in a thread is one that the main loop wrote, after reading what
  the subagent found.** The mod gives each subagent's report to the main loop in a turn of its own,
  with the comment that the report answers, and posts the text that the turn ends with to that
  comment's thread. The user then has one contact, the main loop, which passes on only what it has
  read. A turn of its own keeps what the main loop writes of a report out of the turn of another
  prompt, whose answer goes to another thread. Where the server no longer runs, the report goes to
  the main loop as Claude Code delivers it, so that it isn't lost. The mod writes to a thread only
  what no turn of the main loop can: the note that work failed, as the failed turn writes nothing.\
  Over: the subagent's report in the thread as it stands, as spot 0.2.0 posted it. Issue #184 found
  the user reading long answers from a subagent they never talk with. Over Claude Code's own
  delivery of a report into the turn under way too, as what the main loop wrote would then show in
  the thread of another prompt, or in none.
- **The main loop writes to a thread the conclusion and one reason, in one to three plain
  sentences, in the comment's language, with paths and code only where the user asks.** The user
  reads the thread beside the file that the page shows, and issue #184 found a long answer full of
  names hard to follow.
- **The main loop decides when each comment's work starts: work on different files, or on parts of
  a file far apart, at once, and work on the same part with one subagent together, or after the work
  before it, in the order the comments came. The mod keeps no queue of the work, and refuses no
  Agent call.** Only the model can tell from the comments which part each touches, and two subagents
  that change one file at once may write over each other's change. The main loop's turn ends at
  once, saying where the work stands, so the main loop is free for the next comment.\
  Over: changes one at a time in the order they came, held by the mod, as spot 0.3.0 ran them.
  Issue #207 found a change to one file waiting behind a change to another, and the Agent call that
  the mod refused showing as an error in Claude Code's terminal.
- **`/spot:up` has the main loop read the facts of the page's comments and what the user is after
  there, once the server runs, and the mod has it read them again after a compaction or a `/clear`
  while the server runs.** spot usually runs inside rn, whose orchestrator gives the main loop its
  role, so spot gives no role and no steps, only what the main loop needs to judge each comment on
  its own. A real session of Claude Code 2.1.345 kept of the file only its path after a compaction,
  and nothing of it after a `/clear`.\
  Over: a note beside each prompt of the page, as spot 0.3.0 gave it. Issue #209 found that on
  Claude Code 2.1.345 the note never reached the main loop, as a plugin's own hook doesn't run on a
  prompt that the plugin's code submits, and a note added as the turn starts reached the main loop
  only after its answer.
- **A subagent asks the user nothing. Where it needs the user's choice, it stops and reports what
  to decide, the main loop asks it in the thread in plain words, the user answers by a reply, and
  the subagent that has the thread goes on with the answer.** Subagents can't use AskUserQuestion,
  as [Claude Code's documentation on subagents](https://code.claude.com/docs/en/sub-agents) says.
  The main loop asks in the turn of the report, which works on the comment, so the question shows in
  the comment's thread, and the turn ends with it. The subagent already holds what the thread is
  about. The user may take any time to answer, and no other comment's work waits on it.\
  Over: a card in the thread, as the user chose, since a card holds the main loop's turn until the
  user answers, and every other comment waits on that turn.
- **Each answer says what the work left unchecked or open.** The user takes a change that the
  answer doesn't qualify as tried and done.
- **A permission request of a turn or a subagent that works on a comment shows as a card in the
  comment's thread, the terminal's dialog stays open beside it where Claude Code shows one, and the
  first answer counts.** The user answers where they work, and a background subagent, whose request
  shows no dialog while a hook may still answer it, would otherwise wait on the terminal. A hook's
  answer that comes while the dialog is open closes the dialog. The mod finds the comment by the
  tool call under way that the request is about, and ends the card once that call goes on, as when
  the terminal answered first, so the card never asks what no longer waits.
- **The mod waits for the page's decision as the answer to its request to the server, which the
  server holds until the user decides.** Claude Code counts a hook's own waiting against a budget
  of seconds, but none of a call of the hook's that is in flight, and the user may take minutes. A
  request waits ten minutes at most, the longest that Claude Code lets one wait, and then goes to
  the terminal's dialog.\
  Over: the decision through the mod's pull of the page's commands, as the hook would wait on its
  own and run out its budget.
- **A turn or a subagent that fails, or that the user interrupts, shows in its thread, and the page
  sends the comment again under its own id.** The user sees that the work stopped and why, and goes
  on without writing the comment again. As the comment keeps its own id, the thread shows one
  comment where the user sent one. A reply sent again carries only what comes before it in its
  thread.
- **Stop and Resolve end a thread's work through the mod: the main loop's turn by `turn.abort`, and
  a subagent by TaskStop as the main loop's call.** Only the mod reaches Claude Code's engine.
  Resolve also ends each open card of the thread, as a hook that waits on a gone thread's card would
  otherwise hold its request for up to ten minutes.
- **The mod submits the page's prompts and the subagents' reports one at a time.** The next goes
  only once the turn of the one before ends. Claude Code can take prompts queued together in one
  turn, and then no thread gets an answer of its own.\
  Over: submitting each prompt as it comes, as Claude Code's queue merges them.
- **Each prompt names its command's id in its first line, each Agent call that works on a comment
  names the comment by that id, as `(<id>) ` at the start of its description, and a message to its
  subagent names a reply the same way at the start of its summary where the reply goes on with the
  work. A message that names no comment, or names the one that the subagent already answers, leaves
  its report where it was.** A turn's start carries the prompt's text, so the mod ties the turn to
  the thread by that id. The work of a comment that waits starts in the turn of another prompt or of
  a report, so the call that starts a subagent names the comment that its report answers, and a
  message names the reply that its next report answers, until another message names a new one. A
  later comment that changes work under way passes its word on in a message that names no new
  comment, so the result shows in the earlier comment's thread, where that comment's answer
  promised it. An Agent call that names no comment, such as one of a role that the session runs for
  its own work, runs as Claude Code runs it, and its report reaches the main loop as Claude Code
  delivers it.\
  Over: the comment of the turn that the call comes in, as spot 0.3.0 tied each subagent, since
  a waiting comment's report would then go to another comment's thread.
- **Where the main loop puts a comment's work after other work, it calls the mod's tool `wait`
  with the comment's id, and the thread shows the comment waiting its turn, open or folded, until
  an Agent call names its id.** The user sends comment after comment, and knows at a glance which
  of them wait, which run, and which have their answer. Every tool call reaches the mod's hooks,
  while the turn's text reads the same whether it says the work waits or answers in full.\
  Over: the turn's text as the comment's answer, as before, since the user took the comment for
  done until its work started.
- **A comment whose work starts after its own turn ended shows running again, and one whose
  subagent a later reply of its thread takes on ends, the sentence that handed it on standing as its
  answer.** The thread shows each work that runs, and Stop and Resolve reach it, as for work that
  starts in the comment's own turn. The subagent's report then answers the reply, so the comment
  before it keeps the sentence as its answer.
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
- **The sentence that hands a comment's work on shows in the thread at once.** The user knows that
  an answer follows, and where the work stands, such as behind the work on the same part.
- **A reply carries its thread so far: each comment and reply before it, with Claude Code's answer
  where it came.** A new subagent never saw the thread, nor does the main loop hold it whole after
  a compaction or a `/clear`, and a short reply such as "yes" means nothing without what the thread
  last asked.\
  Over: the thread's id alone, which leads to the comment but not to the answers in its thread.
- **A comment sent while Claude Code is busy shows only that it waits its turn.** The turn that
  keeps it waiting works on another comment, whose words belong in that comment's thread.\
  Over: a quick word from a tool-less fork of the session's own conversation that said what Claude
  Code was busy with, as spot 0.1.0 to 0.3.0 showed it. The user found the work on other comments
  in it. Each turn now ends once it hands the work on, so a comment waits only a moment.
- **The token sits after `#` in the address, and the page sends it in a header.** A browser never
  sends the part after `#` in a request, so the token stays out of request lines and logs. A header
  goes only with requests that the page's own code makes. The server also takes a request only from
  what it serves: a `Host` and an `Origin` of the exact address that `/spot:up` gave, or, for a read
  of a shown HTML file's folder, the `null` origin that the file's sandbox gives it.\
  Over: a query string, which goes with every request. Over a cookie too, as the browser sends
  a cookie with requests that other sites start.
- **The mod reaches the server over a Unix socket that only the user who started the session can
  open.** The mod's side, which submits prompts to the session and stops the server, stays off the
  network, even where the page listens on every address inside a Docker Sandbox.\
  Over: the mod's requests on the page's port, which anyone who reaches that port could try.
- **The server is a Bun process of its own, and the mod pulls from it.** The mod's engine can fetch
  but has nothing that listens, so the mod can't take a request from the browser or the server.
- **The server keeps the work in `.spot/` at the repository's top, and the preferences in spot's
  data folder.** The threads and the view, the mode among them, belong to one repository, so the
  next `/spot:up` there goes on where the user left off. The scheme, the language, and the widths
  are the same in every repository. `.spot/` holds a `.gitignore` of its own.\
  Over: a line in the user's `.gitignore`, which changes the user's repository.
- **`claude --resume` starts the server again on the same address and port, with the same
  token.** A page left open links to the server again.\
  Over: a new token, which the open page would carry no longer.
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
- **The server listens on spot's own port first, and on a free port only where another program
  uses that one.** The user publishes a port that stays the same to the host of a sandbox once, and
  a page left open links to it again. A free port keeps a second server, as of another repository,
  from failing. The server started again by `claude --resume` takes the kept port alone.\
  Over: a port that the user sets, which asks the user what spot can pick. Over a free port on
  each start too, which needs a new `sbx port publish` each time.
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
- **The page asks for the pull request's files no more than once at a time, and the changes that
  come during a run share the next run.** Each run asks gh over the network. A fix writes many files
  at once, and each file would otherwise start a run of its own.
- **The mod asks Haiku to translate a file's prose through `$.model.complete`, in one call with no
  tools on Claude Code's own credentials.** The call starts sooner and costs less than a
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
  that they never translate costs nothing. Translate turns off when the user opens another file or
  switches between a file and its diff. In PR mode, a Markdown file's rendered diff has Translate
  too. A text file's diff shows its lines with no Translate, as no one has asked to translate one.\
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
  comes from, and Claude Code finds what the user read. A text file shows by its lines while
  Translate is off, as code does. While Translate is on, the text file shows by its paragraphs, as
  Haiku takes a paragraph whole.
- **The page judges the language of a file over all its prose, counting each Japanese character
  as much as an English word, and sends no block of a file written in the page's language.** A
  sentence in Japanese holds about as many characters as the same sentence in English holds words.
  So a word of the other language among the prose doesn't change the file's language, and a file
  that the user already reads costs nothing.
- **The page asks Haiku for at most 8 blocks at once, in the order that the file reads.** The top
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
- **A question to choose shows on the page only where the main loop asks it in a turn that works on
  a comment or reply, as a card in that comment's thread.** The user is talking in that thread then,
  so the card shows beside what the question comes from. A turn that the user starts in the
  terminal has no thread, so its questions stay in the terminal's dialog alone.
- **The mod takes the question as the main loop calls the tool, and leaves the terminal's dialog
  open beside the card.** The mod takes whichever answer comes first, the page's or the dialog's,
  and the page's closes the dialog. The mod's engine stops a hook's clock while the dialog is open,
  so a question waits as long as the user takes. A user at the terminal answers there as before.\
  Over: a tool that replaces the dialog or drives the terminal, as askq, tlive, ccgram, and
  cc-remote-approval each do, because the user then can't answer in the dialog.
- **The page's answer reaches Claude Code as the tool's own result, in the form that the dialog
  gives.** Claude Code reads the answer as the user's, and goes on with the turn.\
  Over: the answer as a prompt, which would wait in the mod's queue for the end of the turn that
  the question holds open.
- **The mod alone decides which answer ends the question, and posts to the server how the card
  ends.** Only the mod holds the call. The server takes one answer for a card, and refuses one sent
  after the card ended, and the mod drops one that comes after the call ended. The card and the
  terminal thus never disagree, and the user answers each question once.
- **The server ends each open card, with no answers, when it starts.** A card's call ends with
  Claude Code's process, such as when the user quits while a question waits. The page then never
  takes an answer that reaches no one.
- **Each card takes its comment's id as its own.** Claude Code asks one question to choose at a
  time, so a thread holds one open card at most.\
  Over: an id of each card's own, which guards against one case alone. The user answers in the
  terminal, and then answers the same card on the page before the page shows that card ended. By
  then a second card is open in the same thread, and the late answer meets it.
- **The page's answer comes to the mod in its pull of the page's commands.** The mod can take no
  request, as the decision on the server says, so the answer reaches the waiting call within one
  pull.\
  Over: a pull of its own, which would double the mod's requests to the server for what one pull
  carries.
- **The page marks with a tag the option that Claude Code recommends, and shows its label without
  the words that say so.** AskUserQuestion has no field for a recommendation, so Claude Code says it
  at the end of the option's label.

## Related documents

- [DESIGN.md](DESIGN.md): the page's look.
- [README.md](README.md): how to build the page.
- [spot's README](../../plugins/spot/README.md): how to install and use spot.
