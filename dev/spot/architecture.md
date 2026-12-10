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
    T["MCP tools mcp__spot__start and mcp__spot__stop"]
    M["Mod: hooks/register.ts"]
    S["Main loop and its subagents"]
  end
  B["Bun server: server/index.ts"]
  subgraph BR["The user's browser"]
    P["Page"]
    H["HTML file in a sandboxed frame, with the picker first in it"]
    L["The browser's localStorage: each translation"]
  end
  O["Other sites, such as a content delivery network (CDN)"]
  HK["Claude Haiku, through Claude Code's own client"]
  W[".spot/state.json at the repository's top"]
  D["spot's data folder: preferences.json and the socket"]
  SK -->|call| T
  T -->|served by| M
  M <-->|"function hooks: prompt.submit, turn.start, turn.complete, agent.spawn, agent.report, tool.call of AskUserQuestion"| S
  M -->|"spawns bun with SPOT_TOKEN, SPOT_ADDRESS, SPOT_PORT, SPOT_SOCKET, SPOT_DATA"| B
  M -->|"HTTP over a Unix socket: GET /commands every 250 ms, POST /results, /progress, /interims, /handoffs, /answers, /questions, /choices, /session, /stop"| B
  M -->|"$.model.complete: one block of a file's prose, the page's language, and the block's form"| HK
  P -->|"HTTP with X-Spot-Token: POST /api/commands, PUT /api/view, PUT /api/preferences, POST /api/choices, DELETE /api/threads/id, GET /api/images/path, GET /api/html?path"| B
  B -->|"SSE on GET /api/events: ready, thread, result, session, changed, resolved"| P
  P -->|"opens at the file's address, then posts: point, reload, restore"| H
  P <-->|"reads a block's translation before asking for it, writes each that comes"| L
  H -->|"posts: picked, point off, used, place"| P
  H -->|"HTTP GET /html/key/path, with no token: the file, and each file of its folder that it loads"| B
  H -->|"loads what the file names, as a browser does"| O
  B <-->|reads at start, writes at each change| W
  B <-->|reads at start, writes at each change| D
```

Each box is a part of spot, a store of its data, or a party outside it, and each arrow says what
one does to another, with what it hands on. A subgraph holds what runs in one place.

As the session starts, the mod gives it the tools that the skills call. `mcp__spot__start` spawns
the server and gives the page's address. The mod then pulls the page's commands and routes each by
`hooks/commands.ts`: a comment or a reply becomes a prompt, `compact` and `clear` run as slash
commands, `tree`, `file`, `keys`, `pr`, and `diff` run as scripts of `plugins/spot/scripts`, and
`translate` goes to Haiku as one completion. Each result, step, and answer goes back to the server,
which sends it to the page as an event.

A switch in the page's header picks one of two modes. Local shows the repository's files as they
stand, and PR shows the files that the branch's pull request changes. In PR mode, the page asks
`pr` for the pull request's files and for the commit where the branch left its base branch. When
the user opens a file, the page asks `diff` for the file's unified diff from that commit to the
working tree, and for the file's whole text on each side. The page shows a Markdown file rendered
with its diff on it, and Source and every other file as the unified diff. `pr` takes the base
branch's name from gh and the rest from git.

The page asks `pr` again on each `changed` event, and asks `diff` again on each change to the open
file. Each fix then shows in the file list and in the diff as Claude Code writes it. The file list
also gains each file that a fix adds to the pull request, and drops each file that a fix takes out
of it.

A comment on the diff carries the `diff` flag and the side of its lines, and its thread keeps both.
Each mode then shows its own threads. A question on no file shows in both modes.

The page shows an HTML file as it looks, in a frame. The server sends the file sandboxed, so that
the file works as in a browser while it stays apart from the page and spot's API. The server
answers for which files of the repository the frame may load, and for where each element starts in
the file's source. The picker is a script that the server puts first into each HTML file that it
sends. The picker answers for telling the page what the user picked and where in the file the user
was. The page answers for which source lines a pick stands for, and for when to show the file
again.

Each file opens as written. A Markdown file and a text file, which the page shows in plain ink
rather than colored as code, have Translate in their header. Where the user turns on Translate and
the file's prose is in the other of English and Japanese, the page shows that prose in the page's
language. The page answers for which files are text, which language the file's prose is in, which
of its blocks are prose, and where each translation shows. A block's form says whether the
block is Markdown or plain text. The mod answers for what it asks Haiku of a block, and Haiku puts
the block's words into the page's language. Each translation shows in the element of its block,
which still names the block's source lines, so a comment on it goes on as one on the block as
written does.

A question to choose that the main loop asks in the turn of a comment or reply goes to the server
too. The server shows the question as a card in that comment's thread. The page's answer comes back
to the mod by the same pull.

## A comment's way through the session

```mermaid
sequenceDiagram
  participant P as Page
  participant B as Bun server
  participant M as Mod
  participant F as Tool-less fork
  participant S as Main loop
  participant A as Background subagent
  P->>B: POST /api/commands, comment on a file's lines or on one side of its diff
  B-->>P: 202 with the command's id, then SSE thread, taken
  M->>B: GET /commands
  B-->>M: the comment, with its id
  alt Claude Code is busy with a turn
    M->>F: fork the conversation, ask what it's busy with
    F-->>M: one or two sentences
    M->>B: POST /interims
    M->>B: POST /progress, waiting
    Note over M: The comment waits in the mod's queue until the turn ends
  end
  M->>S: submit the prompt, which names the id, with HANDOFF beside it
  M->>B: POST /results, submitted
  S->>M: turn.start
  M->>B: POST /progress, running
  alt the comment only asks a question
    S->>M: agent.spawn
    M->>A: spawn, with background set to true
    S->>M: turn.complete, one sentence that hands the question on
    M->>B: POST /handoffs
    M->>S: submit the next prompt in the queue
    A->>M: agent.report, the report
    M->>B: POST /answers
    Note over M: The mod takes the report, so the main loop never gets it
  else the comment asks for a change
    S->>M: turn.complete, after the change
    M->>B: POST /answers
    M->>S: submit the next prompt in the queue
  end
  B-->>P: SSE thread, with the answer in its thread
```

## A question to choose, from the call to its answer

```mermaid
sequenceDiagram
  participant P as Page
  participant B as Bun server
  participant M as Mod
  participant D as Terminal's dialog
  participant S as Main loop
  S->>M: tool.call of AskUserQuestion, with its questions
  alt the turn is no comment's or reply's, or the server doesn't run
    M->>D: open the dialog, by next
    D-->>M: the tool's result
    M->>S: the tool's result
  else the turn is a comment's or reply's
    M->>B: POST /questions, the comment's id and the questions
    B-->>P: SSE thread, with the card in its thread
    M->>D: open the dialog, by next
    alt the page answers first
      P->>B: POST /api/choices, the comment's id and the answers
      B-->>P: 202
      M->>B: GET /commands
      B-->>M: the answers, with the comment's id
      M->>D: close the dialog, by returning with next pending
      M->>S: the tool's result, with the page's answers
    else the terminal answers first
      D-->>M: the tool's result, with the terminal's answers
      M->>S: the tool's result
    else the dialog closes with no answer
      D-->>M: the refusal, or the turn interrupted
      M->>S: the refusal
    end
    M->>B: POST /choices, the comment's id and the answers, or none
    B-->>P: SSE thread, with the card ended and its answers
  end
  opt the server starts while a card is open, as after Claude Code quit with a question waiting
    B-->>P: SSE thread, with the card ended and no answers
  end
  opt the page answers after the card ended
    P->>B: POST /api/choices
    B-->>P: 409, as the card ended
  end
```

## An HTML file's pick and reload

```mermaid
sequenceDiagram
  actor U as User
  participant P as Page
  participant H as Frame of the HTML file
  participant B as Bun server
  participant O as Other sites
  U->>P: open an HTML file
  P->>B: GET /api/html?path, the file's path
  B-->>P: the file's address, which holds a key of its folder
  P->>H: open the frame at the address
  H->>B: GET the file
  B-->>H: the file, sandboxed, each start tag marked with where it starts, the picker first
  H->>B: GET each file of the repository that it names
  alt the file lies outside the HTML file's folder
    B-->>H: 403
  else
    B-->>H: the file, sandboxed
  end
  H->>O: GET what it names from other sites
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
  Note over P,B: The comment goes on as in a comment's way through the session
  B-->>P: SSE changed, a path that the frame shows or loaded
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
          P->>B: POST /api/commands, translate: the block, the page's language, and its form
          M->>B: GET /commands
          B-->>M: the translate command, with its id
          Note over M: The mod asks Haiku at once, even while a turn runs
          M->>K: one completion, with no tools
          alt Haiku gives the translation
            K-->>M: the block in the page's language
            M->>B: POST /results, the translation
            B-->>P: SSE result
            P->>L: keep the translation
          else Haiku gives none
            K-->>M: the reason it gives none
            M->>B: POST /results, why
            B-->>P: SSE result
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

- **The mod submits the page's prompts one at a time.** The next goes only once the turn of the
  one before ends. Claude Code can take prompts queued together in one turn, and then no thread
  gets an answer of its own.\
  Over: submitting each prompt as it comes, as Claude Code's queue merges them.
- **Each prompt names its command's id in its first line.** `turn.start` carries the prompt's
  text, so the mod ties the turn, and any subagent that the turn starts, to the thread by that id.\
  Over: asking Claude Code to copy the comment's first line into the subagent's prompt, as the mod
  already holds the id and the model may not copy it.
- **A question goes to a background subagent, and a change stays in the main loop.** Subagents
  answer several questions side by side, and the next prompt goes on while a subagent works. The
  mod sets `background` to true whatever the call asked. Changes stay in one loop, one at a time.
  The sentence that hands the question on shows in the thread at once, so the user knows that an
  answer follows.\
  Over: the main loop answering every comment, as each question then waits behind each change.
- **A subagent's report goes to its question's thread, and never to the main loop.** The mod takes
  the report at `agent.report`. Claude Code delivers a report into the turn under way, or starts a
  turn for it, and the main loop writes of it there, so what it wrote would show in the thread of
  another prompt, or in none. Where the server no longer runs, the report goes to the main loop, so
  that it isn't lost.\
  Over: telling the main loop to write nothing of a report, as spot 0.1.0 did, which the main loop
  didn't always follow: it asked the user about one question in the thread of another.
- **A reply carries its thread so far: each comment and reply before it, with Claude Code's answer
  where it came.** The main loop never gets a subagent's report, and a short reply such as "yes"
  means nothing without what the thread last asked.\
  Over: the thread's id alone, which leads the main loop to the comment but not to a subagent's
  answer.
- **A tool-less fork of the session's own conversation gives the quick word.** A comment sent
  while Claude Code is busy waits for the turn to end. The fork knows what the turn is doing, and
  has no tools, so it only answers and changes nothing. The fork names no effort, as a level other
  than the session's may write the whole conversation to the cache again. The quick word speaks as
  Claude Code, in the first person.\
  Over: a reply labeled as another AI's, which the user found needless, as the fork is the same
  conversation.
- **The token sits after `#` in the address, and the page sends it in the `X-Spot-Token`
  header.** A browser never sends the part after `#` in a request, so the token stays out of
  request lines and logs. A header goes only with requests that the page's own code makes. The
  server also takes a request only from what it serves: a `Host` and an `Origin` of the exact
  address that `/spot:up` gave, or, for a read under `/html/`, the `null` origin that the sandbox
  of a shown HTML file gives it, as the decision on reads there explains.\
  Over: a query string, which goes with every request. Over a cookie too, as the browser sends
  a cookie with requests that other sites start.
- **The token is 128 random bits, in 22 characters of URL-safe Base64.** A guess stays out of
  reach, and the address stays short.
- **The mod reaches the server over a Unix socket of mode 0600.** The mod's side, which submits
  prompts to the session and stops the server, stays off the network, even where the page listens
  on `0.0.0.0` inside a Docker Sandbox. Only the user who started the session can open the socket.
  Its path takes 8 characters of the session's id, as macOS allows a socket path of 103 bytes.\
  Over: the mod's requests on the page's port, which anyone who reaches that port could try.
- **The server is a Bun process of its own, and the mod pulls from it every 250 ms.** The mod's
  engine gives `$.http.fetch` but nothing that listens, so the mod can't take a request from the
  browser or the server.
- **The server keeps the work in `.spot/` at the repository's top, and the preferences in spot's
  data folder.** The threads and the view, the file picked, the card open, and the mode among them,
  belong to one repository, so the next `/spot:up` there goes on where the user left off. The
  scheme, the language, and the widths are the same in every repository. `.spot/` holds a
  `.gitignore` of its own, `*`, and the server writes each file whole through a `.new` file that
  takes its place.\
  Over: a line in the user's `.gitignore`, which changes the user's repository.
- **`claude --resume` starts the server again on the same address and port, with the same
  token.** The mod keeps them in its store as the session ends, so a page left open links to the
  server again.\
  Over: a new token, which the open page would carry no longer.
- **The server listens on `127.0.0.1`, and on `0.0.0.0` only where `SANDBOX_NAME` in the
  session's environment says that it runs inside a Docker Sandbox.** Only there does port
  publishing need it. To learn whether the user published the port, the mod asks `/spot-probe`
  through `host.docker.internal`, and the server answers with a digest of the token, so the token
  itself goes nowhere.
- **The user sets another address as `SPOT_ADDRESS` in Claude Code's environment, and no
  port.** The address has an answer without the user, so the install asks nothing, and a user
  whose environment the judgment of sbx misreads sets it under `env` in a settings file.\
  Over: options in the manifest's `userConfig`, which Claude Code asks for at each install, even
  an option with a default.
- **Inside a Docker Sandbox, `/spot:up` gives the `sbx port publish` command only where the server
  listens on every address, `0.0.0.0` or `::`.** sbx forwards a published port to the sandbox's
  network interface, so a server on the sandbox's loopback never gets the connection. The host's
  browser reaches the port at the host's `127.0.0.1`, and a server on one address refuses that
  `Host`. On any other address, `/spot:up` asks no probe, and says why the host's browser can't open
  the page and how to set the address.\
  Over: the command on every address, as spot 0.1.0 gave it, which the user ran to no end.
- **The server listens on port 7531 first, and on a free port only where another program uses
  7531.** The user publishes a port that stays the same to the host of a sandbox once, and a page
  left open links to it again. A free port keeps a second server, as of another repository, from
  failing. The server started again by `claude --resume` takes the kept port alone.\
  Over: a port that the user sets, which asks the user what spot can pick. Over a free port on
  each start too, which needs a new `sbx port publish` each time.
- **An HTML file shows in a frame, sent with a `Content-Security-Policy` that sandboxes it with
  scripts, forms, dialogs, pop-ups, and downloads allowed, pop-ups free of the sandbox, but no
  origin of its own, and with `frame-ancestors 'self'`.** The file's own styles and scripts run, so
  the file shows as it looks and works as in a browser. The frame keeps the file's styles off the
  page's. With no origin of its own, what the file runs reads neither the page, which holds the
  token, nor spot's API. Each file that it loads from the server goes out with the same policy, so a
  module, a page that it opens, or the file opened in a tab of its own runs sandboxed too. A pop-up
  leaves the sandbox, so that a link that opens another site in a new tab works there as in a
  browser, while a file of spot's server that opens in it still runs sandboxed by the policy that
  it comes with. Only spot's page can frame the file. The server reads each file again for each
  request, because Claude Code changes it.\
  Over: the frame's `sandbox` attribute alone, as the file opened at its address in a tab of its
  own would then run with the page's origin.
- **The server lets in a read under `/html/` from the `null` origin, and sends each file there
  readable by any origin.** The requests that a sandboxed file makes for what it loads come from
  the `null` origin. A browser lets the file read a module or a font only where any origin may read
  it. The server allows both, so what the file loads from its folder loads as in a browser. The
  rest of the guard stays: such a request reads a file and changes nothing, and the API still asks
  for the token.
- **An HTML file loads from the repository only the files of its own folder and the folders under
  it, at an address that holds a key of that folder: 132 bits of a hash of the folder keyed by the
  token.** A script that the file loads from another site reads only that folder, so the rest of
  the repository's code stays out of its reach, as a browser long kept a local HTML file to its
  folder. The only key that the file's scripts can read is the one in the file's own address, and
  that key opens that folder alone. The server makes the key again for each request, so it keeps
  none. A request for a file outside the folder, such as one through `../`, gets a 403 with no
  message of its own in the browser, because the README already names the limit for the user.\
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
  nearest element that the source holds, such as the Mermaid block, as the source holds nothing
  finer.
- **The page finds a pick's lines from its marks in the source that the frame shows, read as the
  HTML standard's parser reads it, and opens no form where the file's lines are no longer that
  source.** An element runs from its start tag to its end tag, or to where the browser ends it.
  The comment thus lands on the lines that the user saw, and the thread and the fix go as on lines
  of text.\
  Over: the marks alone, read against the file's current lines, as a trial showed a pick in a
  frame older than the file opening the form on another element's line while Claude Code edited
  the file.
- **A click works as in a browser, and only while Point in the file's header is on does it pick
  the element under it, and the file's own handlers don't get that click. A pick or Esc turns Point
  off.** The user uses what reacts to a click as usual, such as a deck's slides or a link, and
  picks as with a browser's element picker, with the element lit as the pointer passes over it.\
  Over: a pick on each click, as the user could then neither turn a slide nor use a link or a
  button of the file.
- **The page and the picker talk by messages whose `spot` names what each is, sent to any origin,
  and each side hears only the other's window and only a message of the form it knows.** The
  frame has no origin to name. The file's scripts share the frame's window with the picker, so
  the page takes a message of the picker's form that one of them sends, such as `picked`, as the
  picker's. Such a message opens at most the comment form, as a pick does, and reaches nothing
  else outside the frame.
- **The page shows the file again in a new frame once the server reports a change to the file or
  to any file that the frame loaded from the server, at the `#` that the frame's address had, with
  each scrolled element back where it was.** The picker reports to the page each file that the
  frame loads, so a change to the file's styles or scripts shows too. The user stays where the file
  keeps its place after `#`, such as a deck's slide, and at the same place. While the file lays
  out, the picker keeps scrolling each element back, because a diagram that a script draws makes
  the file longer a moment after the file loads. The picker stops at the user's first scroll, key,
  or touch, so it pulls the user nowhere they didn't go.\
  Over: code for each slide framework, as no general way brings back a slide that a deck keeps in
  its script alone. Such a deck starts again at its first slide.
- **PR mode's diff runs from where the branch left the pull request's base branch to the working
  tree, read by git on the user's machine.** GitHub's Files changed starts at the same place, and a
  fix shows the moment Claude Code writes it, before its push. `pr` takes the merge base of HEAD
  and the base branch's upstream, the remote-tracking branch that the local branch of that name
  follows. The upstream stands where the remote's base branch stood at the last fetch, and the
  local branch may lag behind it. If the base branch has no local branch of its name, `pr` refuses
  with git's error, as no use of spot has met that case.\
  Over: `gh pr diff`, which gives what GitHub holds, so a fix would show only after its push.
- **PR mode lists and diffs a file that git doesn't track yet, as Local mode lists it.** A new file
  that a fix makes shows the moment Claude Code makes it, before its commit.
- **`pr` and `diff` give each path unchanged, with none of git's quoting.** `diff` writes the path
  that `pr` gave into its header, so the page reads each path as the file list gives it.\
  Over: git's quoted paths, which name a path with an unusual character otherwise than the file
  list does.
- **`diff` refuses a binary file and a diff of more than 1 MiB.** A larger diff would make the page
  slow to draw, and the mod reads at most 4 MiB of what a script writes.
- **`@pierre/diffs`, at a pinned version, draws the unified diff that Source and every file that
  isn't Markdown show.** It highlights with Shiki, which the page already uses, and takes a unified
  patch as git gives it. With the whole text of each side that `diff` gives, it shows the unchanged
  lines around a change on the user's press, so the user reads a change in its context. The threads
  lie in the page's own lane beside their lines, as they do beside a file's lines in Local mode. The
  page sets its look by the library's own CSS variables and reads the library's kinds of lines, and
  an update of the library may change both. Source shows a Markdown file's numbered lines in Local
  mode, and a file that isn't Markdown has no rendered view of its diff, so the unified diff is the
  least that serves the review of each.
- **PR mode opens a Markdown file rendered with its diff on it, as Local mode opens it rendered.**
  The user reviews a Markdown file as they read it. The page renders the file in the working tree
  and marks each block that the diff adds lines to as added. Before such a block, the page shows
  the blocks that the diff removes in its place, rendered from the side where the branch left the
  base branch and marked as removed. A removed item of a list shows among the items of its list, as
  a list such as the CHANGELOG is what a pull request changes most. A comment on a block names its
  lines and its side, as one on lines of the unified diff does.\
  Over: the unified diff alone, which shows a Markdown file's source, not how it reads.
- **A comment's lines lie on one side of the diff: `old` for removed lines, counted in the file
  where the branch left the base branch, and `new` for added and unchanged lines, counted in the
  working tree.** A line's number names a line only in its version of the file, and the prompt names
  the side, so Claude Code counts the lines in that version. A line of the other side that the
  user picks with Shift starts a new selection.\
  Over: a selection across both sides, which no single range of line numbers names.
- **A comment in PR mode says that it's on the pull request's diff, whether it names lines or the
  file alone.** Claude Code then commits and pushes its fix to the pull request, so the fix
  reaches the pull request with no word from the user beyond the talk.
- **The page keeps the mode in the address, as its search parameter `mode`, and in the view in
  `.spot/`.** A reload or a step back shows the same mode, and the address still holds its token
  and the file that it names. The address that `/spot:up` gives names no mode, so the page that it
  opens takes the mode from the view, as it takes the file picked. From then on, the view keeps
  each mode that the address names, so that Local holds whether the user picked it or reached it by
  a step back.\
  Over: the address alone, which opens each `/spot:up` in Local, though the user asked that the next
  `/spot:up` open where they left off, the mode included.
- **The page runs no more than one `pr` at a time, and the changes that come during a run share
  the next run.** Each run asks gh over the network. A fix writes many files at once, and each file
  would otherwise start a run of its own.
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
- **A question to choose shows on the page only where the main loop asks it in the turn of a
  comment or reply, as a card in that comment's thread.** The user is talking in that thread then,
  so the card shows beside what the question comes from. A turn that the user starts in the
  terminal has no thread, so its questions stay in the terminal's dialog alone.
- **The mod takes the question at `tool.call`, and leaves the terminal's dialog open beside the
  card.** `next` opens the dialog, and the mod takes whichever answer comes first, the page's or
  the dialog's. Where the page's answer comes first, the mod returns it as the tool's result with
  `next` still pending, which closes the dialog. The mod's engine stops a hook's clock while `next`
  is pending, so a question waits as long as the user takes. A user at the terminal answers there
  as before.\
  Over: a tool that replaces the dialog or drives the terminal, as askq, tlive, ccgram, and
  cc-remote-approval each do, because the user then can't answer in the dialog.
- **The page's answer reaches Claude Code as the tool's own result, in the form that the dialog
  gives.** Each question's text maps to its answer, with the options picked joined by commas. Where
  the user writes an answer on the card or says that they don't know, the answer is those words.
  Claude Code reads the answer as the user's, and goes on with the turn.\
  Over: the answer as a prompt, which would wait in the mod's queue for the end of the turn that
  the question holds open.
- **The mod alone decides which answer ends the question, and posts to the server how the card
  ends.** Only the mod holds the call, so the mod ends the card: with the page's answers, the
  terminal's, or none where the dialog closed with no answer. The server keeps the card in its
  thread and takes one answer for it. The server refuses an answer sent after the card ended. The
  mod drops an answer that comes after the call ended. The card and the terminal thus never
  disagree, and the user answers each question once.
- **The server ends each open card, with no answers, when it starts.** A card's call ends with
  Claude Code's process, such as when the user quits while a question waits. When the server
  starts, such as when `claude --resume` starts it again, no call waits for any card that `.spot/`
  kept. The page then never takes an answer that reaches no one.
- **Each card takes its comment's id as its own.** Claude Code asks one question to choose at a
  time, so a thread holds one open card at most.\
  Over: an id of each card's own, which guards against one case alone. The user answers in the
  terminal, and then answers the same card on the page before the page shows that card ended. By
  then a second card is open in the same thread, and the late answer meets it.
- **The page's answer comes to the mod in the pull of `GET /commands`.** The mod can take no
  request, as the decision on the server says, and it pulls the page's commands already, so the
  answer reaches the waiting call within one pull.\
  Over: a pull of its own, which would double the mod's requests to the server for what one pull
  carries.
- **The page marks with a tag the option whose label ends in `(Recommended)`, and shows the label
  without those words.** AskUserQuestion has no field for a recommendation. Claude Code puts the
  option it recommends first, with `(Recommended)` at the end of its label, so the page marks that
  option apart from its name.

## Related documents

- [DESIGN.md](DESIGN.md): the page's look.
- [README.md](README.md): how to build the page.
- [spot's README](../../plugins/spot/README.md): how to install and use spot.
