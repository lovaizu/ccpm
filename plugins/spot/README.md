# spot

spot is a Claude Code plugin that lets you comment on any lines of any file in your repository from
a page in your browser, and sends each comment to your Claude Code session.

TODO: the thread that each comment, on lines or on the whole file, starts at its place on the page,
where Claude Code's answer shows, you reply and ask for the fix, and Resolve takes it off the page
once you're done.

spot is in development, at version 0.1.0. It runs only where Claude Code has turned on plugins'
function hooks for your account, which you can't turn on yourself. Where it runs, you can pick a
file, comment on its lines, and see each change to it at once. The page doesn't keep the comments
that you've sent yet: once sent, each one lives in your session's conversation.

TODO: in place of the sentence that the page doesn't keep the comments yet, what it keeps of the
threads: each one stays while spot's server runs, a reload of the page included.

spot is for you when you have Claude Code make a document or code in your repository and you review
what it made. With it, you point at the exact lines that your feedback is about, talk the fix
through in the same session, and see the fix on the page once Claude Code makes it, without waiting
for a pull request review.

## Non-goals

- spot doesn't show a diff or review a pull request: it shows each file as it stands. Review the
  diff in the pull request.
- spot doesn't edit files on the page: Claude Code makes each change as you talk in the session.
- spot doesn't let anyone else comment: only you, on your machine, reach the page. For others'
  reviews, use the pull request.
- TODO: that spot doesn't keep a thread once its server stops, such as when the session ends, and
  that what you and Claude Code said in it stays in the session's conversation.
- spot doesn't add to its file list the files made after the page opened. Reload the page to see
  them.

## Requirements

- macOS or Linux: `uname` shows it.
- Claude Code 2.1.332 or later: `claude --version` shows it.
- Plugins' function hooks, which `/spot:up` runs on, turned on for your account: once you install
  spot, typing `/spot:up` in Claude Code lists spot's command.
- [Bun](https://bun.com/docs/installation) 1.4.5 or later, on the `PATH` of Claude Code:
  `bun --version` shows it.
- Git, as spot lists your repository's files with it: `git --version` shows it.

## Installation

```console
claude plugin marketplace add lovaizu/ccpm
claude plugin install spot@ccpm
```

Start Claude Code in your repository and run `/spot:up`. Claude judges whether the session runs
inside a Docker Sandbox, and answers in the language of your conversation with it, with the page's
address exactly as spot gives it. In a conversation in English, the answer reads:

```console
❯ /spot:up

● spot - start (MCP)(isInsideSbx: false)
  ⎿  Claude judged that this session runs outside a Docker Sandbox (sbx). Open http://127.0.0.1:7531/#token=ad53b285aa5a716c6fbb281db9ed6f8ceca4ac465374ee78f58a30d1d891d541

● Claude judged that this session runs outside a Docker Sandbox (sbx). Open http://127.0.0.1:7531/#token=ad53b285aa5a716c6fbb281db9ed6f8ceca4ac465374ee78f58a30d1d891d541
```

### Reach the page from a Docker Sandbox

Where Claude Code runs inside a Docker Sandbox (sbx), run `/spot:up` as you would elsewhere, with no
setting to change. `/spot:up` checks whether the host's port reaches its server. Where the port
isn't published to the host yet, the answer gives the command to run on the host, then the page's
address:

```console
❯ /spot:up

  Ran 1 shell command

● spot - start (MCP)(isInsideSbx: true, sandboxName: "my-sandbox")
  ⎿  Claude judged that this session runs inside the Docker Sandbox (sbx) my-sandbox. On the host, run:

     sbx port publish my-sandbox 7531:7531
     … +3 lines

● Claude judged that this session runs inside the Docker Sandbox (sbx) my-sandbox. On the host, run:

  sbx port publish my-sandbox 7531:7531

  Then open http://127.0.0.1:7531/#token=ad53b285aa5a716c6fbb281db9ed6f8ceca4ac465374ee78f58a30d1d891d541
```

Run the command in a terminal on the host, then open the address in the host's browser. Where the
port is already published, as after you ran the command for an earlier `/spot:up`, the answer gives
the page's address alone:

```console
❯ /spot:up

  Ran 1 shell command

● spot - start (MCP)(isInsideSbx: true, sandboxName: "my-sandbox")
  ⎿  Claude judged that this session runs inside the Docker Sandbox (sbx) my-sandbox, whose port 7531 is published to the host. Open http://127.0.0.1:7531/#token=ad53b285aa5a716c6fbb281db9ed6f8ceca4ac465374ee78f58a30d1d891d541

● Claude judged that this session runs inside the Docker Sandbox (sbx) my-sandbox, whose port 7531 is published to the host. Open http://127.0.0.1:7531/#token=ad53b285aa5a716c6fbb281db9ed6f8ceca4ac465374ee78f58a30d1d891d541
```

spot's server answers only at the address that `/spot:up` gives, so open `127.0.0.1`, not
`localhost`. For who can reach the port that the command publishes, see
[Can someone else read your code through the page?](#can-someone-else-read-your-code-through-the-page).

### Set the address or the port yourself

Where Claude's judgment is wrong, as the first sentence of `/spot:up`'s answer shows, or Claude Code
runs in another kind of container, set the address yourself:

1. Run `/plugin`, choose spot, then **Configure options**, and set **Address**: `0.0.0.0` in a
   container, so that a port published to the host reaches spot's server, or `127.0.0.1` outside
   one.
2. In a container that `docker run` starts, publish the port by `-p 127.0.0.1:7531:7531`.
3. Start a new Claude Code session and run `/spot:up`. A session keeps the address that its first
   `/spot:up` started the server on.

If another program uses port 7531, set **Port** to a free number in the same place. `/spot:up`'s
answer then gives that number.

## Walkthrough

At the end, you have the README of your project fixed where you pointed, and you see the fix on the
page, from one comment on five of its lines.

Your project, tidy, is a small Python tool. Its README gives the command that installs it, but
not the Python it needs. In Claude Code, in the project's folder, you run `/spot:up`:

```console
❯ /spot:up

● spot - start (MCP)(isInsideSbx: false)
  ⎿  Claude judged that this session runs outside a Docker Sandbox (sbx). Open http://127.0.0.1:7531/#token=ad53b285aa5a716c6fbb281db9ed6f8ceca4ac465374ee78f58a30d1d891d541

● Claude judged that this session runs outside a Docker Sandbox (sbx). Open http://127.0.0.1:7531/#token=ad53b285aa5a716c6fbb281db9ed6f8ceca4ac465374ee78f58a30d1d891d541
```

You open the address in your browser and pick `README.md` at the side. You press the number of line
5, then the number of line 9 with Shift held, which selects the Installation section. You write
your comment under it:

![spot's page with lines 5 to 9 of README.md selected and a comment on them](images/comment.png)

You press **Send to Claude Code**, or Enter, as in Claude Code's prompt. The comment enters your
session as a prompt that names the file and the lines, and Claude Code fixes the README:

```console
› Prompt from the spot plugin
❯ A comment from spot on README.md, lines 5-9:

  Say which Python tidy needs before the command, as pyproject.toml gives it.

  Ran 1 shell command

● Update(README.md)
  ⎿  Added 3 lines
       4
       5  ## Installation
       6
       7 +tidy needs Python 3.10 or later.
       8 +Install it with pip:
       9 +
      10  ```console
      11  pip install tidy
      12  ```
```

The page shows the fixed README once Claude Code writes it, with no reload:

![spot's page showing README.md with the new lines 7 and 8 on the Python that tidy needs](images/fixed.png)

To take the talk further, such as to ask for different wording, write in the session as you always
do.

TODO: in place of the paragraph on writing in the session, the rest of the run as screens from it,
kept in images/: Claude Code's answer in the comment's thread on the page, your reply there that
asks for the fix, the same reply in the session's conversation, the fixed README, and Resolve
taking the thread off the page.

## How it works

spot sends your comment on the lines that you picked into your Claude Code session as a prompt that
names the file and the lines, and shows the file again each time it changes.

TODO: in place of the sentence on what spot sends and shows, the one way with the threads: spot
keeps your talk with Claude Code at its place in the file, as a thread whose every message also goes
through your session.

TODO: a heading of its own and its answer for each of these doubts:

- "Can you comment on a whole file, not only on its lines?": the comment on the file as a whole,
  and the prompt that names the file alone.
- "Does Claude Code's answer land in the right thread?": the answer of the turn that each prompt
  from spot started, shown in that prompt's thread alone.
- "Does what you say in a thread stay in the terminal's conversation?": each reply entering the
  session as the next prompt that names the file and the lines, beside Claude Code's answer.
- "How do you ask for the fix?": a reply in the thread, with no button of its own.
- "What happens to a thread once you're done, or reload the page?": how Resolve takes it off the
  page, and how the threads stay while spot's server runs.

### "Telling Claude Code which lines you mean takes long, and it still guesses wrong."

You select the lines on the page, and spot writes the file's path and the line numbers into the
prompt, as `A comment from spot on README.md, lines 5-9:`. Claude Code reads exactly the lines that
you mean, and you write only what's wrong with them.

### "Does the comment start a conversation of its own?"

No. `/spot:up` starts spot's server from your session, and spot hands each comment to that same
session as your next prompt. Claude Code knows everything that you've talked through so far, and you
go on talking there.

### "Which keys send the comment?"

The keys of your Claude Code's prompt. Enter sends the comment, and Shift+Enter or Ctrl+J starts
a new line, as in Claude Code. Where your `~/.claude/keybindings.json` binds other keys to
`chat:submit` or `chat:newline` in its `Chat` context, the page takes those keys as Claude Code
does. spot reads `keybindings.json` as the page opens, so reload the page once you change it. Where
spot can't read `keybindings.json`, as when it isn't JSON, the page says why, and only the **Send to
Claude Code** button sends the comment. When you type Japanese, the Enter that confirms your input
method's conversion sends nothing.

TODO: that a reply in a thread sends and breaks a line by the same keys.

### "What if Claude Code is still at work when you send a comment?"

The comment waits. spot hands it to the session as your next prompt, and Claude Code takes it once
it's done with what it's doing. You can comment on several places in a row without watching the
session.

### "Do you have to reload the page to see the fix?"

No. spot's server watches the files of your repository, and sends the page the path of each file
that changes, once its writes pause. The page reads the file that you have open again, so you see
the fix within a moment of Claude Code writing it.

### "Can someone else read your code through the page?"

No one on another machine can. spot's server listens on your machine's `127.0.0.1` alone. Inside a
Docker Sandbox, the server listens on the sandbox's own addresses. There, the command that
`/spot:up` gives publishes the server's port to the host's `127.0.0.1` alone. The server shows your
files only for a request that names the exact address that `/spot:up` gave, comes from a page of
that address, and carries the random token that the address holds after `#`. The server refuses each
other request, except the one by which `/spot:up` checks that the port reaches its own server. That
request gets the token's SHA-256 digest, which `/spot:up` compares with the digest of its own token.
No one can work out the token from its digest. The token stays in your browser, never in a request's
address, so it doesn't reach a server's log or another site. The page loads nothing from other
sites.

## Documentation

- [Changelog](CHANGELOG.md): for you after an update, the changes in each version.
- [Issues](https://github.com/lovaizu/ccpm/issues): where you ask for help or report a fault.

## License

[MIT](LICENSE)

- The code of UI SDK that the page in `dist/` holds is under
  [Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0).
