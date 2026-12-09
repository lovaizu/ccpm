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
  P["Page in the browser"]
  W[".spot/state.json at the repository's top"]
  D["spot's data folder: preferences.json and the socket"]
  SK -->|call| T
  T -->|served by| M
  M <-->|"function hooks: prompt.submit, turn.start, turn.complete, agent.spawn, agent.report"| S
  M -->|"spawns bun with SPOT_TOKEN, SPOT_ADDRESS, SPOT_PORT, SPOT_SOCKET, SPOT_DATA"| B
  M -->|"HTTP over a Unix socket: GET /commands every 250 ms, POST /results, /progress, /interims, /handoffs, /answers, /session, /stop"| B
  P -->|"HTTP with X-Spot-Token: POST /api/commands, PUT /api/view, PUT /api/preferences, DELETE /api/threads/id, GET /api/images/path"| B
  B -->|"SSE on GET /api/events: ready, thread, result, session, changed, resolved"| P
  B <-->|reads at start, writes at each change| W
  B <-->|reads at start, writes at each change| D
```

As the session starts, the mod gives it the tools that the skills call. `mcp__spot__start` spawns
the server and gives the page's address. The mod then pulls the page's commands and routes each by
`hooks/commands.ts`: a comment or a reply becomes a prompt, `compact` and `clear` run as slash
commands, and `tree`, `file`, `keys`, `pr`, and `diff` run as scripts of `plugins/spot/scripts`.
Each result, step, and answer goes back to the server, which sends it to the page as an event.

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
  mode, and a file that isn't Markdown has no rendered view, so the unified diff is the least that
  serves the review of each.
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

## Related documents

- [DESIGN.md](DESIGN.md): the page's look.
- [README.md](README.md): how to build the page.
- [spot's README](../../plugins/spot/README.md): how to install and use spot.
