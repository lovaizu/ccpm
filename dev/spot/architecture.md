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
  %% TODO(rn@ccpm): the way of a question to choose, which task 003 of the steering makes: the
  %% tool.call hook on AskUserQuestion, POST /questions and /choices, and POST /api/choices.
  subgraph CC["Claude Code session"]
    SK["/spot:up and /spot:dn skills"]
    T["MCP tools mcp__spot__start and mcp__spot__stop"]
    M["Mod: hooks/register.ts"]
    S["Main loop and its subagents"]
  end
  B["Bun server: server/index.ts"]
  P["Page in the browser"]
  W[".spot/state.json at the repository's top"]
  D["spot's data folder: preferences.json and the socket"]
  SK -->|call| T
  T -->|served by| M
  M <-->|"function hooks: prompt.submit, turn.start, turn.complete, agent.spawn, agent.report, tool.call of AskUserQuestion"| S
  M -->|"spawns bun with SPOT_TOKEN, SPOT_ADDRESS, SPOT_PORT, SPOT_SOCKET, SPOT_DATA"| B
  M -->|"HTTP over a Unix socket: GET /commands every 250 ms, POST /results, /progress, /interims, /handoffs, /answers, /questions, /choices, /session, /stop"| B
  P -->|"HTTP with X-Spot-Token: POST /api/commands, PUT /api/view, PUT /api/preferences, POST /api/choices, DELETE /api/threads/id, GET /api/images/path"| B
  B -->|"SSE on GET /api/events: ready, thread, result, session, changed, resolved"| P
  B <-->|reads at start, writes at each change| W
  B <-->|reads at start, writes at each change| D
```

As the session starts, the mod gives it the tools that the skills call. `mcp__spot__start` spawns
the server and gives the page's address. The mod then pulls the page's commands and routes each by
`hooks/commands.ts`: a comment or a reply becomes a prompt, `compact` and `clear` run as slash
commands, and `tree`, `file`, and `keys` run as scripts of `plugins/spot/scripts`. Each result,
step, and answer goes back to the server, which sends it to the page as an event.

<!-- TODO(rn@ccpm): the way of a question to choose, which task 003 of the steering makes, so that
the paragraph below holds. -->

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
  P->>B: POST /api/commands, comment on a file's lines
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

<!-- TODO(rn@ccpm): the way of a question to choose, which task 003 of the steering makes, so that
the sequence below holds. -->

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
  server also refuses a `Host` or an `Origin` other than the exact one that `/spot:up` gave.\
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
  data folder.** The threads and the view belong to one repository, so the next `/spot:up` there
  goes on where the user left off. The scheme, the language, and the widths are the same in every
  repository. `.spot/` holds a `.gitignore` of its own, `*`, and the server writes each file whole
  through a `.new` file that takes its place.\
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

<!-- TODO(rn@ccpm): the way of a question to choose, which task 003 of the steering makes, so that
the decisions below hold. -->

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
