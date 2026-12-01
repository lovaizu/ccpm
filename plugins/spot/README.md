# spot

![On spot's page, a click picks line 10 of src/tidy/cli.py and a comment on it asks to close the file once it's read; Claude Code changes the line to path.read_text(), and its answer shows in the comment's thread beside the line](images/concept.webp)

spot is a Claude Code plugin that lets you comment on any lines of any file in your repository from
a page in your browser, and sends each comment to your Claude Code session.

Each comment, on lines or on the file itself, stays on the page as a thread, in a lane at the right
of the file, beside the place it's about. Claude Code's answer shows in the thread, you reply there
and ask for the fix, and **Resolve** takes the thread off the page once you're done.

spot is in development, at version 0.1.0. It runs only where Claude Code has turned on plugins'
function hooks for your account, which you can't turn on yourself. Where it runs, you can pick a
file, read its code colored by its language, read a Markdown file rendered with its Mermaid
diagrams drawn, comment on its lines, on a block, a code line, or a table cell of the rendered
Markdown, or on the file itself, talk in each comment's thread, and see each change to the file at once. The page's header shows the branch, its pull request, and the share of the
session's context in use, and compacts or clears the session. Once you stop spot by `/spot:dn`, the
next `/spot:up` goes on where you left off, in this session or a later one.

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
- Optionally, [`gh`](https://cli.github.com/), GitHub's own command, for the page's header to show
  the pull request of your branch: `gh pr view` in your repository shows the pull request. Without
  it, the header shows the branch alone.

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
  ⎿  Claude judged that this session runs outside a Docker Sandbox (sbx). Open http://127.0.0.1:7531/#token=1wTfwaC_r7t0RFQ-aaZS6Q

● Claude judged that this session runs outside a Docker Sandbox (sbx). Open http://127.0.0.1:7531/#token=1wTfwaC_r7t0RFQ-aaZS6Q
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

  Then open http://127.0.0.1:7531/#token=1wTfwaC_r7t0RFQ-aaZS6Q
```

Run the command in a terminal on the host, then open the address in the host's browser. Where the
port is already published, as after you ran the command for an earlier `/spot:up`, the answer gives
the page's address alone:

```console
❯ /spot:up

  Ran 1 shell command

● spot - start (MCP)(isInsideSbx: true, sandboxName: "my-sandbox")
  ⎿  Claude judged that this session runs inside the Docker Sandbox (sbx) my-sandbox, whose port 7531 is published to the host. Open http://127.0.0.1:7531/#token=1wTfwaC_r7t0RFQ-aaZS6Q

● Claude judged that this session runs inside the Docker Sandbox (sbx) my-sandbox, whose port 7531 is published to the host. Open http://127.0.0.1:7531/#token=1wTfwaC_r7t0RFQ-aaZS6Q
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

### Stop spot

When you're done, run `/spot:dn` in the same session. spot's server stops and frees its port, and
Claude answers in the language of your conversation with it. In English, the answer reads:
`spot's server stopped, and port 7531 is free. The next /spot:up goes on where you left off.`

The next `/spot:up`, in this session or a later one in the same repository, opens the page where you
left off: each thread that you haven't resolved, with its answers, which answers you've read, the
file that you picked, and the card open in the lane. The page also keeps the scheme and the
language that you picked and the widths that you gave the file list and the lane. For where spot keeps them, see
[Where does spot keep what you leave?](#where-does-spot-keep-what-you-leave)

The server also stops when the session ends. The next `/spot:up` goes on where you left off then
too. Where you resume that session by `claude --resume`, spot's server starts again by itself, on the
same address, so the page that you left open links to it again, with its threads as they were. A
`/clear` or a `/compact` leaves the server running, and the page goes on as it was.

## Walkthrough

At the end, you have the README of your project fixed where you pointed, after one comment on five
of its lines and one reply in its thread, and the page holds no thread left open.

Your project, tidy, is a small Python tool. Its README gives the command that installs it, but
not the Python it needs. In Claude Code, in the project's folder, you run `/spot:up`:

```console
❯ /spot:up

● spot - start (MCP)(isInsideSbx: false)
  ⎿  Claude judged that this session runs outside a Docker Sandbox (sbx). Open http://127.0.0.1:7531/#token=1wTfwaC_r7t0RFQ-aaZS6Q

● Claude judged that this session runs outside a Docker Sandbox (sbx). Open http://127.0.0.1:7531/#token=1wTfwaC_r7t0RFQ-aaZS6Q
```

You open the address in your browser and pick `README.md` in the file list at the left. The README
opens rendered, so you press **Source** in the file's header to see its numbered lines. You press
the number of line 5, then the number of line 9 with Shift held, which selects the Installation
section. The comment form opens as a card in the lane at the right of the file, beside line 9, and
you write your comment there:

![spot's page with lines 5 to 9 of README.md selected and a comment on them](images/comment.png)

You press Enter, as in Claude Code's prompt and as the line under the field says. The comment
enters your session as a prompt that names the file and the lines, as
`A comment from spot on README.md, lines 5-9 (<id>):`. Claude Code reads the README and
`pyproject.toml`. Its answer shows in the comment's thread, open in the lane at the right of the
file, beside line 9:

![spot's lane with the comment's thread open beside line 9, showing Claude Code's answer, which proposes a line on Python 3.10 and asks whether to make the edit](images/answer.png)

You agree with what Claude Code proposes, so you reply in the thread:

![spot's lane with the comment's thread open beside line 9, showing the reply "Fix it so." written under Claude Code's answer](images/reply.png)

You press Enter, as the line under the reply field says. The reply enters your session as your
next prompt, which names the same lines. Claude Code fixes the README. Your session's conversation holds the reply and the
fix, after your comment and Claude Code's answer:

```console
› Prompt from the spot plugin
❯ A reply from spot on README.md, lines 5-9 (b02c72ae-4762-490e-bb60-e05907edeb5e):

  Fix it so.

● Update(README.md)
  ⎿  Added 2 lines
       4
       5  ## Installation
       6
       7 +tidy needs Python 3.10 or later. Install it with pip:
       8 +
       9  ```console
      10  pip install tidy
      11  ```

  Ran 2 shell commands

● I added "tidy needs Python 3.10 or later. Install it with pip:" to the Installation section of
  README.md and committed it as 21abe2e. I didn't push, because the repo has no remote.
```

Once Claude Code writes the README, the page shows the fixed file with no reload. The thread shows
Claude Code's answer under your reply:

![spot's page showing README.md with the new line 7 on the Python that tidy needs, and Claude Code's answer under the reply in the thread](images/fixed.png)

You press **Resolve** at the bottom right of the thread. The thread leaves the
lane, and the README shows as it now stands:

![spot's page showing the fixed README.md with no thread left in the lane](images/resolved.png)

## How it works

spot sends your comment on the lines that you picked into your Claude Code session as a prompt that
names the file and the lines, and shows the file again each time it changes.

spot keeps your talk with Claude Code at its place in the file, as a thread whose every message
also goes through your session.

### "Can you comment on a whole file, not only on its lines?"

Yes. The plus at the top of the lane, beside the file's path, opens the comment form for the whole
file there. Rest the pointer on it, and it shows its name, **Comment on the file**.
The prompt then names the file alone, as `A comment from spot on README.md (<id>):`, and the
file's threads lie at the top of the lane, beside the file's path.

### "Does Claude Code's answer land in the right thread?"

Yes. Each prompt that spot sends names an id of its own, the `<id>` in its first line. Once the turn
that the prompt started ends, spot takes Claude Code's last answer of that turn and shows it under
that prompt in its thread alone. Where Claude Code hands a question to a subagent in that turn,
the subagent's report is the answer under that prompt, as
[Do you wait for one answer before you ask the next?](#do-you-wait-for-one-answer-before-you-ask-the-next)
says. A turn that you start in the terminal shows in no thread.

Where you interrupt the turn, the thread says that you interrupted it, in place of an answer, even
where Claude Code had written part of one.

### "Does what you say in a thread stay in the terminal's conversation?"

Yes. Each reply enters the session as your next prompt, which names the file and the lines, as
`A reply from spot on README.md, lines 5-9 (<id>):`. The session's conversation holds your comment,
each reply, and Claude Code's answers, as if you had typed them there. Where a subagent answers a
question, its report reaches the session's conversation too, as each background subagent's report
does.

### "How do you ask for the fix?"

Reply in the thread, as you would in the terminal, such as `Fix it so.` The thread has no button of
its own for the fix: what you ask is a reply like any other.

### "Where does a thread show, and how do you tell that Claude Code answered?"

Each thread is a card in the lane at the right of the file, beside the last line it's on, as Google
Docs keeps its comments beside the text. The threads on the file itself lie at the top of the lane,
beside the file's path. The lane shows from the moment the page opens, before you pick a file, so
the page keeps one layout. It stays as wide as you make it, whether a thread is open or not, and
scrolls with the file, so a long talk never hides the lines that it's about. Its cards keep clear
of the scrollbar at its right, even where the scrollbar lies over the page, as on a Mac.

Only one thread is open at a time, as the card where you read Claude Code's answers and reply. Each
of the others folds to one row beside its line: its lines and the start of its comment. Press a
row to open its thread, and the one that was open folds to its row. Press the open thread's row, or
the fold mark at its top right, to fold it too. The open thread of a line comes first among its threads, with the others folded under
it. The open card pushes the cards below it down, and its messages scroll inside it once they run
long. While a thread is open, the file marks its lines, or the file's header for a thread on the
file itself.

A new comment's form opens in the lane too, as a card beside the lowest line you selected, whichever
you pressed last, or at the lane's top for the whole file.

While threads of the file lie out of view, an arrow at the lane's top or bottom edge points to
them and says how many there are, such as ↓ 3, and names itself Previous thread or Next thread when
you rest the pointer on it. Press it to scroll to the nearest of them and open it, and the thread
that was open folds. So from a file that you've just opened at its top, ↓ takes you to its first
thread, and each press after takes you to the next.

Where a thread holds an answer that you haven't read yet, its row says **New answer**, and the mark
goes once you open the thread. spot remembers which answers you've read, both when you reload the
page and when you next run `/spot:up`.

Claude Code's answers show their Markdown rendered: headings, lists, emphasis, code, quotes,
tables, and links to other sites, which open in a new tab. A link to a path or an image shows as its
text, as the page loads nothing from other sites.

### "How do you find the files that hold threads?"

The file list shows where your threads lie, so you find them again once you've moved to another
file. A file with threads that you haven't resolved shows their count at the end of its row, and
each folder that holds such a file shows a dot there, folded or open, so you see from a folded
folder that threads lie inside it. The count and the dot change as you comment and resolve, and go
once you resolve a file's last thread.

### "Does the page color the code as your editor does?"

Yes. The page colors the keywords, strings, functions, types, numbers, and comments of each file
by its language, each kind in a hue of its own, so you tell them apart at a glance. A light page
takes the colors of Catppuccin Latte, and a dark page those of Catppuccin Mocha, two themes of
[Catppuccin](https://catppuccin.com/). The code takes the faces of its tokens as well, such as its comments in italic, and a
Markdown file's strong text in bold and its emphasis in italic. You pick lines, and the threads lie
beside them, the same in a colored file as in a plain one.

The page colors the languages common in repositories, so that spot stays small. It finds a file's
language by the file's extension or its whole name, in capitals or not, from the names that
[Shiki](https://shiki.style/languages), the highlighter that the page uses, gives the language:

| Language           | Names                                       |
| ------------------ | ------------------------------------------- |
| C                  | `c`                                         |
| C++                | `cpp`, `c++`                                |
| C#                 | `csharp`, `c#`, `cs`                        |
| CSS                | `css`                                       |
| Diff               | `diff`                                      |
| Dockerfile         | `docker`, `dockerfile`                      |
| Go                 | `go`                                        |
| HTML               | `html`                                      |
| INI                | `ini`, `properties`                         |
| Java               | `java`                                      |
| JavaScript         | `javascript`, `js`, `cjs`, `mjs`            |
| JSON               | `json`                                      |
| JSON with comments | `jsonc`                                     |
| JSX                | `jsx`                                       |
| Kotlin             | `kotlin`, `kt`, `kts`                       |
| Makefile           | `make`, `makefile`                          |
| Markdown           | `markdown`, `md`                            |
| PHP                | `php`                                       |
| Python             | `python`, `py`                              |
| Ruby               | `ruby`, `rb`                                |
| Rust               | `rust`, `rs`                                |
| SCSS               | `scss`                                      |
| Shell              | `shellscript`, `bash`, `sh`, `shell`, `zsh` |
| SQL                | `sql`                                       |
| Swift              | `swift`                                     |
| TOML               | `toml`                                      |
| TSX                | `tsx`                                       |
| TypeScript         | `typescript`, `ts`, `cts`, `mts`            |
| XML                | `xml`                                       |
| YAML               | `yaml`, `yml`                               |

So `app.ts` and `Dockerfile` show colored. A file in any other language shows in plain text, as
does a file whose colors fail to load, such as when spot's server stops.

A line longer than 1000 characters, such as one of a minified bundle, shows in plain text, as
coloring it would hold up the page. A line that Claude Code changes shows in plain text for a
moment, until the page has colored it again.

### "Can you read a Markdown file as it renders?"

Yes. A Markdown file, one whose name ends in `.md` or `.markdown`, opens rendered, as GitHub
renders it: its headings, lists, emphasis, quotes, tables, and code, each code block colored by its
language as a file of that language is. Links show as they do in Claude Code's answers. The switch
at the right of its path turns it to **Source**, which shows its lines as any other file shows, and
back to **Rendered**.

An image that names a file of your repository shows, as GitHub shows it: an SVG, PNG, JPEG, GIF,
or WebP file, named by a path from the Markdown file's folder, such as `images/overview.svg`, or
from the repository's top, such as `/docs/images/overview.svg`. The image changes as its file
changes. An image of another site shows its alt text alone, as the page loads nothing from other
sites. Where the page can't show an image, it shows the alt text and the reason, such as a file
that isn't in the repository or lies outside it through a link, or a file that isn't one of those
five kinds, so you see what to fix.

A code block of the language `mermaid` shows as its diagram, in the page's colors, and changes with
the page's light or dark scheme. Where Mermaid can't draw a diagram, such as one with a mistake in
it, the block shows its source under Mermaid's reason, so you see what to fix. The page loads
Mermaid only once a diagram shows.

In the rendered view, you comment on a block in place of lines: a paragraph, the text of a list
item, a heading, a diagram, or a table. Press the block, or the number of its first line in the
margin beside it, and the comment form opens beside it, on the source lines that the block comes
from. The prompt names those lines, as `A comment from spot on README.md, lines 3-4 (<id>):`, so
Claude Code reads the Markdown that you mean.

A code block, such as a directory tree, carries the number of each of its lines in the margin, and
you pick its lines as you pick lines in the source view: press a line or its number, then press
another with Shift held to pick the lines between. The comment form opens beside the lowest line you
picked, as in the source view, and the prompt names those source lines.

In a table, you can also comment on one cell: press the cell, and the comment form opens beside its
row. The prompt names the row's source line and the cell, by its column's header and its text, as
`A comment from spot on docs/plan.md, line 12, the cell in the column "Status" that reads "Done"
(<id>):`, so Claude Code finds the very cell on that line. Where the column's header is empty, the
prompt names the column by its number. The table's number in the margin picks the whole table.

Each thread lies beside what it's on: the block, the line of a code block, or the cell's row. The
page marks the block, the lines, or the cell while its thread is open, as it marks lines in the
source view. A thread that you started on lines in the source view shows in the rendered view too,
beside the block or the line of a code block that holds its last line, and a thread on a cell shows
beside its line in the source view.

spot keeps your choice of Source or Rendered for every Markdown file, with the rest of the work, so
a reload or the next `/spot:up` shows Markdown as you left it.

### "Can you give the file more room?"

Yes. Drag the border between the file list and the file, or the one between the file and the lane
of threads. Each border also moves by the arrow keys once you focus it by Tab. spot keeps the widths
that you give the file list and the lane, in every repository, so the page opens at them next time.

### "Does the page follow your system's light or dark?"

Yes. The page starts in your system's light or dark. The button at the right of the header shows
the scheme in use, a screen for System, a sun for Light, or a moon for Dark, and each press turns the
page to the next of them, so you pick your own or go back to your system's. spot keeps your choice
in every repository, so the page opens in it next time.

### "Can the page show its words in Japanese?"

Yes. The page shows its own words in English or in Japanese: its buttons, labels, the names that
show on hover, its questions, and its notifications. It starts in your browser's language,
and in English where that's neither. The globe beside the scheme's button shows the language in
use, `EN` or `JP`, and each press turns the page to the other, as the name that shows on hover
says. spot keeps your choice with the scheme, so the
page opens in it next time, in every repository.

The language of the page changes only its own words. Claude Code answers in the language of your
conversation with it, whichever language the page shows, and a comment's prompt names its file and
lines in English. A notification that gives a reason from spot's server or from Claude Code, such
as why Claude Code didn't take a comment, gives that reason in their words.

### "What happens to a thread once you're done, or reload the page?"

The fold mark at the top right of the open thread, which shows **Collapse thread** when
you rest the pointer on it, folds the thread to its row and keeps it, and a press on the row opens
it again. **Resolve**, at the bottom right of the thread, takes the thread off the
page for good, as it says when you rest the pointer on it. spot keeps each thread that you haven't
resolved, so a reload of the page, or the next `/spot:up` after `/spot:dn`, shows them again.

**Clear comments**, at the right of the lane's header, deletes every thread of the file that you
have open at once. It first asks, such as **Delete 5 threads?**, and does nothing where you press
**Cancel** or Escape. The threads of other files stay.

### "Where does spot keep what you leave?"

spot keeps the work in the folder `.spot/` at the top of your repository, whatever folder of it
the session is in: each
thread that you haven't resolved, with its answers, which answers you've read, the file that you
picked, the card open in the lane, and whether Markdown shows rendered. The folder holds a `.gitignore` of its own that leaves all of
`.spot/` out of git, so `git status` never shows it, and you add no line to your own `.gitignore`.
The work goes when you remove the folder, as when you remove a worktree with it.
Where the file that you picked is no longer a file of the repository, as once it's removed or
moved, the page lets it go and asks you to pick a file. The x at the right of the file's header,
**Close file** on hover, closes the file as an editor's tab does, and the page then shows no file,
across reloads too, until you pick one.

spot keeps your preferences, the scheme, the language, and the widths of the file list and the lane, in the
data folder that Claude Code gives spot, which an update of spot keeps. They hold in every
repository.

spot writes each change as it happens, so a session that ends without `/spot:dn` loses nothing.
Where Claude Code answers a comment or reply while spot's server doesn't run, its thread shows no
answer to it, as no server hears the answer. The answer stays in the session's conversation.

Where spot can't read what it kept, as after you edit `.spot/state.json` by hand, `/spot:up` names
the file and what's wrong in it. Fix the file, or remove it to start afresh, and run `/spot:up`
again.

### "Telling Claude Code which lines you mean takes long, and it still guesses wrong."

You select the lines on the page, and spot writes the file's path and the line numbers into the
prompt, as `A comment from spot on README.md, lines 5-9 (<id>):`. Claude Code reads exactly the lines that
you mean, and you write only what's wrong with them.

### "Does the comment start a conversation of its own?"

No. `/spot:up` starts spot's server from your session, and spot hands each comment to that same
session as your next prompt. Claude Code knows everything that you've talked through so far, and you
go on talking there.

### "Which keys send the comment?"

The keys of your Claude Code's prompt, which a line under the comment field names, such as
`Enter to send · Shift+Enter or Ctrl+J for a new line`. On a Mac, the line shows the keys by
their symbols, such as `↩` for Enter. Enter sends the comment, and Shift+Enter or Ctrl+J starts
a new line, as in Claude Code. Where your `~/.claude/keybindings.json` binds other keys to
`chat:submit` or `chat:newline` in its `Chat` context, the page takes those keys as Claude Code
does, and the line names them. spot reads `keybindings.json` as the page opens, so reload the page
once you change it. Where spot can't read `keybindings.json`, as when it isn't JSON, the page says
why, shows no line of keys, and a **Send to Claude Code** button under the field sends the
comment in their place. When you type Japanese, the Enter that confirms your input method's
conversion sends nothing.

A reply in a thread sends and starts a new line by the same keys, which a line under the reply
field names too. Neither field has a button to send, as the key does it. Where no key sends, as
where spot can't read `keybindings.json`, a **Reply** button shows under the reply field.

### "What if Claude Code is still at work when you send a comment?"

The comment waits. spot hands it to the session as your next prompt, and Claude Code takes it once
it's done with what it's doing. You can comment on several places in a row without watching the
session.

The thread shows under each comment and reply where it stands, so you need not send it again or
check the terminal:

1. Once you send it, the thread says **Received. Claude Code takes it next.**
2. While Claude Code is busy with another turn, the thread says **Claude Code is busy. It takes this
   when it's done.**
3. Once the turn that it started runs, a turning ring shows beside **Claude Code is working on it**,
   with no percentage, as no one can tell how long a turn takes. Where your system asks for less
   motion, the ring stands still.

Claude Code's answer then takes that place, or the line that says you interrupted the turn.

Where Claude Code is busy with a turn when you send a comment or a reply, a quick word from Claude
Code shows under it within seconds, with what it's busy with. spot gets the quick word from a quick
completion over your session's own conversation, with no tools, through your session's own account,
so Claude Code speaks in it as itself. The quick word comes in the language you wrote in, in muted text at the
left, as the sentence with which Claude Code hands a question on does, such as
`I'm fixing the parser's tests, and I'll answer your comment once that's done.` Claude Code's full
answer follows it in the same thread once Claude Code finishes that work, and both stay there.
The thread shows no quick word where Claude Code was idle when you sent the comment, where the
completion fails, or where Claude Code has started on your comment before the quick word comes.

spot hands the session one comment or reply at a time, and the next once the turn of the one before
ends. Each comment and reply then gets its own answer in its own thread.

### "Do you wait for one answer before you ask the next?"

No. Where a comment or a reply asks a question, such as why a line says what it says, Claude Code hands
it to a subagent of its own in the background and ends its turn, so it takes your next comment at
once. Each subagent's report shows in the thread of the question it answers, so answers to several
questions come back side by side, each in its own thread, in the order they're done.

Where a comment or a reply asks Claude Code to change a file, alone or with a question, Claude Code
makes the change itself, one at a time, as two changes to the same file at once could undo each
other.

The thread shows where each stands as it does for any comment: the turning ring beside
**Claude Code is working on it** turns until the subagent's report, or Claude Code's own answer,
takes its place. Several rings can turn at once, one under each question that a subagent works on.
Once Claude Code hands a question on, the thread shows at once the sentence that Claude Code ends
its turn with, in muted text at the left, such as
`I've handed your question to a subagent; its answer follows in this thread.`, and the ring goes on
turning under it. The subagent's report then takes the ring's place as the answer, and the sentence
stays.

Beside each prompt, spot gives Claude Code a note that the terminal doesn't show: hand a question
to one subagent, end the turn with a sentence to you that says so, and make a change yourself with
none. spot runs each subagent that Claude Code starts in the turn of a comment or a reply in the
background, even where Claude Code asked for the foreground.

### "Can you look after the session from the page?"

Yes. The page's header shows the branch checked out and, where the branch has a pull request, its
number, such as **PR #12**, which opens the pull request in a new tab. A pull request that's merged
or closed says so beside its number. At the right, the header shows the session's context in use
as a thin bar against the model's context window, with its tokens beside it, such as `420K / 1M`,
in English whichever language the page shows.
Past 85%, the bar and the tokens turn orange, before Claude Code compacts the conversation by
itself, and resting the pointer on them shows the share in use, with `time to compact`. Just after
a clear or a compaction, the header says `Context not yet known` until Claude Code's next answer.

Press the bar to open a menu under it of two actions on Claude Code's conversation, each with a
line on what it does. **Compact conversation** summarizes the conversation so far, to free its
context, as `/compact` does in the terminal. **Clear conversation** starts the conversation anew,
as `/clear` does, and the threads on the page stay. Each runs once Claude Code is idle: while
Claude Code is busy with a turn, the header says **Compacts once Claude Code is idle**, or **Clears
once Claude Code is idle**, beside the bar, then shows a turning ring there while it runs. The threads on the page stay as they were. After a clear, each reply enters
the new conversation and names its file and lines, as every reply does.

The header reads the branch, the pull request, and the context used again once each turn ends, and
once a clear or a compaction ends.

### "What if Claude Code doesn't take a comment?"

The page shows why Claude Code didn't take it, and the comment leaves its thread, as the session never got it. A comment
that opened its thread takes the thread off the page with it.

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
sites. An image of a Markdown file comes from your repository alone, with the token, and an SVG
image runs none of the script that it may hold.

## Documentation

- [Changelog](CHANGELOG.md): for you after an update, the changes in each version.
- [Issues](https://github.com/lovaizu/ccpm/issues): where you ask for help or report a fault.

## License

[MIT](LICENSE)

- The code of UI SDK that the page in `dist/` holds is under
  [Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0).
