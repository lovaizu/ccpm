# spot

spot is a Claude Code plugin that lets you comment on any lines of any file in your repository, or
of the diff of your branch's pull request, from a page in your browser, and sends each comment to
your Claude Code session.

spot is for you when you have Claude Code make a document or code in your repository and you review
what it made. You point at the exact lines that your feedback is about, talk the fix through in a
thread beside them, and see the fix on the page once Claude Code makes it, without waiting for a
pull request review.

That goes for any HTML file, too, such as a slide deck or a diagram that Claude Code makes: it
opens as it looks, and you point at an element of it as you see it, while spot finds the source
lines for you.

When Claude Code writes in English and you read Japanese, or the other way round, press
**Translate** on a Markdown file or another text file that isn't code, such as a `.txt` or `.log`
file. The file then reads on the page in the language that the page shows, with its code, diagrams,
and math as written, so you review it without a browser translator.

spot is in development, at version 0.2.0.

## Non-goals

- spot doesn't review a pull request other than your branch's: check out the other one's branch,
  such as by `gh pr checkout <number>`, and run `/spot:up` there.
- spot doesn't post your comments on the pull request: the comments and their threads stay in your
  session and on the page, and only the fixes reach the pull request, as commits that Claude Code
  pushes.
- spot doesn't edit files on the page: Claude Code makes each change as you talk in the session.
- spot doesn't let anyone else comment: only you, on your machine, reach the page. For others'
  reviews, use the pull request.
- spot doesn't add to its file list the files made after the page opened. Reload the page to see
  them.
- spot doesn't translate a code file, such as a `.py` or `.ts` file, into the page's language, not
  even its comments.
- spot doesn't translate an HTML file, such as a slide deck or a diagram, into the page's language.

## Requirements

- macOS or Linux: `uname` shows it.
- Claude Code 2.1.337 or later: `claude --version` shows it.
- Mods, the plugin hooks that `/spot:up` runs on, kept on as Claude Code sets them by default: in
  a folder that holds no mod, `claude plugin test` prints `no hooks module to load`.
- [Bun](https://bun.com/docs/installation) 1.4.5 or later, on the `PATH` of Claude Code:
  `bun --version` shows it.
- Git, as spot lists your repository's files with it: `git --version` shows it.
- Optionally, [`gh`](https://cli.github.com/), for the page's header to show the pull request of
  your branch, and for you to review its diff: `gh pr view` in your repository shows the pull
  request.

## Installation

```console
claude plugin marketplace add lovaizu/ccpm
claude plugin install spot@ccpm
```

Start Claude Code in your repository and run `/spot:up`. The answer gives the page's address:

```console
❯ /spot:up

● spot - start (MCP)
  ⎿  spot found SANDBOX_NAME unset, so this session runs outside a Docker Sandbox (sbx). Open http://127.0.0.1:7531/#token=V9ksX4O4qUfXo5w225TMBg

● spot found SANDBOX_NAME unset, so this session runs outside a Docker Sandbox (sbx). Open http://127.0.0.1:7531/#token=V9ksX4O4qUfXo5w225TMBg
```

Open the address as it stands, with `127.0.0.1`, not `localhost`, as the server answers at that
address alone. The page listens on port 7531, or on a free port where another program uses 7531.

spot takes the session to run inside a Docker Sandbox (sbx) wherever Claude Code's environment
holds the variable `SANDBOX_NAME`, which sbx sets to the sandbox's name. Inside sbx, the answer
first gives the command that publishes the port, such as `sbx port publish my-sandbox 7531:7531`.
Run it in a terminal on the host, then open the address in the host's browser. Once you've published
the port, `/spot:up` gives the address alone.

Where something other than sbx sets `SANDBOX_NAME`, or Claude Code runs in another kind of
container, set the address that the page listens on as `SPOT_ADDRESS` under
[`env`](https://code.claude.com/docs/en/settings-reference#env) in a settings file of Claude Code,
such as `~/.claude/settings.json`: `0.0.0.0` in a container, or `127.0.0.1` outside one.

```json
{
  "env": {
    "SPOT_ADDRESS": "0.0.0.0"
  }
}
```

Then start a new session and run `/spot:up`.

Inside sbx, the host's browser opens the page only where spot's server listens on every address,
`0.0.0.0` or `::`. On any other address, such as `127.0.0.1`, `/spot:up` gives no `sbx port publish`
command, but says why the host's browser can't open the page and what to do.

When you're done, run `/spot:dn`. spot's server stops and frees its port. The next `/spot:up`, in
this session or a later one, opens the page where you left off.

## Walkthrough

https://github.com/user-attachments/assets/ab67c086-705f-410b-b354-8d9e8063b5ba

The video shows spot at work on tidy, the project below, with Claude Code's real answers. The
steps below follow one comment from start to end.

At the end, you have the README of your project fixed where you pointed, after one comment on five
of its lines and one reply in its thread, and the page holds no thread left open.

Your project, tidy, is a small Python tool. Its README gives the command that installs it, but
not the Python it needs. In Claude Code, in the project's folder, you run `/spot:up` and open the
address that it gives.

You pick `README.md` in the file list at the left. The README opens rendered, so you press
**Source** in the file's header to see its numbered lines. You press the number of line 5, then the
number of line 9 with Shift held, which selects the Installation section. The comment form opens
in the lane at the right of the file, beside line 9, and you write your comment there.

You press Enter, as in Claude Code's prompt and as the line under the field says. The comment
enters your session as a prompt that names the file and the lines, as
`A comment from spot on README.md, lines 5-9 (<id>):`. Claude Code's answer shows in the comment's
thread: it proposes a line on Python 3.10, and asks whether to make the edit.

You agree with what Claude Code proposes, so you reply "Fix it so." in the thread.

The reply enters your session as your next prompt, which names the same lines and holds the thread
so far, and Claude Code fixes the README. Your session's conversation holds the reply and the fix:

```console
› Prompt from the spot plugin
❯ A reply from spot on README.md, lines 5-9 (b02c72ae-4762-490e-bb60-e05907edeb5e):

  Fix it so.

  The thread that this reply follows reads so far, oldest first:
  …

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

The page shows the fixed file with no reload, and Claude Code's answer under your reply.

You press **Resolve** at the bottom right of the thread, and the thread leaves the lane.

## How it works

spot sends your comment into your Claude Code session as a prompt that names the file and the
lines, keeps the talk as a thread beside them, and shows the file again each time it changes.

### "Telling Claude Code which lines you mean takes long, and it still guesses wrong."

You select the lines on the page, and spot writes the file's path and the line numbers into the
prompt. Claude Code reads exactly the lines that you mean, and you write only what's wrong with
them. To comment on a file as a whole, press the plus at the top of the lane.

### "Can you ask Claude Code something before you open a file?"

Yes. With no file open, the plus at the top of the lane asks Claude Code a question on no file.
The question enters your session as `A comment from spot (<id>):`, and its answer shows in a thread
in that lane. Close the file to see those threads again.

### "Does the comment start a conversation of its own?"

No. spot hands each comment and reply to the session that ran `/spot:up`, as your next prompt.
Claude Code knows all that you've talked through so far, and the session's conversation keeps each
comment and reply of the thread, as if you had typed it there.

### "Does Claude Code's answer land in the right thread?"

Yes. Each prompt names an id of its own, and spot shows the last answer of the turn that the
prompt started in that prompt's thread alone. A turn that you interrupt shows as interrupted. A
turn that you start in the terminal shows in no thread. The answer of a subagent goes to the thread
of its question alone, and your session never gets it, so Claude Code doesn't write of it while it
works on another comment. A reply brings Claude Code its thread so far, so a short reply such as
"yes" answers what the thread last asked.

### "Do you go back to the terminal when Claude Code asks you to choose?"

No. When Claude Code asks you to choose in a turn that a comment or reply started, the question
shows as a card in that comment's thread. The card lists every option with its description, none
of them chosen yet. A tag marks the option that Claude Code recommends. Where a question takes more
than one option, you pick each that applies. You can also write an answer of your own, or say that
you don't know.

Your answer reaches Claude Code as if you had given it in the terminal. Claude Code then goes on
with the turn in the same thread. The terminal shows the same question meanwhile. An answer there
closes the card, so you answer each question once. A turn that you start in the terminal has no
thread, so you answer its questions in the terminal alone. Claude Code's requests for permission,
such as to edit a file, still show in the terminal alone, as spot doesn't handle them.

### "What if Claude Code is still at work when you send a comment?"

The comment waits, and Claude Code takes it once it's done, so you can comment on several places in
a row. The thread says where each comment stands, from received, through waiting while Claude Code
is busy, to under way. Within seconds, a quick word from Claude Code says what it's busy with, and its
full answer follows in the same thread.

### "Do you wait for one answer before you ask the next?"

No. Claude Code hands each question to a subagent in the background, so answers to several
questions come back side by side, each in its own thread. Claude Code makes each change to a file
itself, one at a time, so that two changes never undo each other.

### "Can you review what a pull request changes?"

Yes. **PR** in the page's header lists the files that your branch's pull request changes. A
Markdown file opens rendered with its diff on it, as **Local** opens it rendered: the page marks
each block that the pull request adds to as added, and shows each block that it removes where it
stood, marked as removed. **Source** in the file's header, and any other file, shows the diff,
colored by its language, and a press beside a change shows the unchanged lines around it. You
select added or removed lines of the diff, or blocks of the rendered file, and comment on them, as
on a file. The prompt names the file, the lines, and their side of the diff: old for removed lines,
and new for the rest. The prompt also says that the comment is on the pull request's diff, so Claude
Code commits and pushes each fix to the pull request. **Local** brings back your repository's files
as they stand.

### "Does the diff show what the pull request holds?"

Yes, and each fix not yet pushed. git on your machine reads the diff from where your branch left
the pull request's base branch to your working tree. GitHub's **Files changed** starts its diff at
the same place. As the diff ends at your working tree, the page shows each fix the moment Claude
Code makes it, with no reload. spot asks `gh` only for the name of the base branch.

### "Can you review a Markdown file as it reads?"

Yes. A Markdown file opens rendered, as GitHub renders it, with its raw HTML, alerts, footnotes,
math, Mermaid diagrams, and images, and a link to another file of your repository opens that file.
There you comment on a paragraph, a diagram, or another block, on lines of a code block, or on one
cell of a table, and the prompt names the source lines it comes from. **Source** in the file's
header shows its numbered lines.

### "Can you review a Japanese file on an English page, or the other way round?"

Yes. Each file opens as written. Press **Translate** in the header of a rendered Markdown file, or
of any other text file that isn't code, one that the page doesn't color as code, such as a `.txt` or
`.log` file or one with no extension. The file's paragraphs and headings then read in the page's
language, from the top of the file down. A translated file that isn't Markdown shows as paragraphs.
A block shows as written until its translation comes. Code blocks, diagrams, math, tables, and raw
HTML stay as written, and so do the code, math, and URLs within a paragraph. A file already in the
page's language stays as written. Press **Translate** again to read the file as written. When you
open the file again, it opens as written, too. In **PR**, a Markdown file's rendered diff has
**Translate** too. A comment on a translated block names the source lines it comes from, so Claude
Code reads what you read in the words of the file.

Claude Haiku translates each block through your Claude Code, apart from the session's conversation.
So the translation comes even while Claude Code is busy, and your conversation never holds it. Haiku
translates nothing until you press **Translate**. Each block that Haiku translates counts toward the
session's cost. Your browser keeps each translation, so Haiku translates a block only once for each
language. When you translate a file again, or Claude Code edits it while it reads translated, the
page sends Haiku only the blocks that Haiku hasn't translated yet.

### "Can you review an HTML file as it looks?"

Yes. An HTML file opens as your browser shows it, with its own styles, scripts, and images from your
repository, and it works as it does there: its links, buttons, keys, and a slide framework's
controls respond as usual, so you still turn a deck's slides as you always do.

To comment on an element of the file, such as a slide or a part of a diagram, pick it with
**Point** in the file's header, as you would with a browser's element picker:

1. Press **Point**. Each element lights up as the pointer passes over it.
2. Click the element that you mean. The comment form opens, and **Point** turns off. Esc also
   turns it off.

The prompt names the source lines of what you clicked, so the thread and the fix go as on lines of
text. Once Claude Code changes the file or a file that it uses, the page shows the new version at
once, scrolled to where you were. A slide deck shows the same slide again where it keeps its slide
in the address after `#`. A deck that keeps its slide only in its own script, such as reveal.js on
its default settings, starts again at its first slide. **Source** in the file's header shows its
numbered lines.

An element that a script in the file draws, such as a node of a Mermaid diagram or a slide that a
framework builds, has no lines of its own in the source. When you click it, the prompt names the
lines of the nearest element that the source holds, such as the Mermaid block or the slide's
section, so say in your comment which node or slide you mean.

The file loads what it names from other sites, such as a slide framework, a Mermaid script, or a
web font, as your browser would. From your repository, it loads only the files of its own folder
and the folders under it, so a file that it names through `../` doesn't load, and the part that
uses that file is missing. For what keeps its scripts away from spot's server and the rest of
your repository, see
[how spot keeps others from reading your code](#can-someone-else-read-your-code-through-the-page).

### "Does the page fit how you work?"

The comment and reply fields send by the keys of your Claude Code's prompt, including those that
your `~/.claude/keybindings.json` sets, and the line under each field names them. The page colors
code by its language, starts in your system's light or dark, and shows its words in English or
Japanese, which the buttons at the right of its header change. The header also shows the branch,
its pull request, and the session's context in use, which a press compacts or clears.

### "What stays after a reload or `/spot:dn`?"

Each thread that you haven't resolved, with its answers, stays, in the folder `.spot/` at the top
of your repository. That folder leaves itself out of git, so `git status` never shows it. The
scheme, the language, and the widths of the panes stay in spot's data folder, the same in every
repository. Where you resume the session by `claude --resume`, the server starts again on the same
address, and the page that you left open links to it again.

### "Can someone else read your code through the page?"

No one on another machine can. spot's server listens on `127.0.0.1` alone, or, inside a Docker
Sandbox, behind a port that the command publishes to the host's `127.0.0.1` alone. It answers only
a request from the page at the address that `/spot:up` gave, carrying the random token after its
`#`. The token stays in your browser, never in a request's address.

Two things load from other sites: an image that a Markdown file shows from another site, as GitHub
shows it, and what an HTML file that you open names there, such as a slide framework, a Mermaid
script, or a web font. Neither request carries the token to those sites. The HTML file's scripts
run apart from the page, so they can't reach spot's server or the rest of your repository.

## Documentation

- [Changelog](CHANGELOG.md): for you after an update, the changes in each version.
- [Issues](https://github.com/lovaizu/ccpm/issues): where you ask for help or report a fault.

## License

[MIT](LICENSE)

- The page in `dist/` holds the code of other packages, each under its own license, such as UI SDK
  under Apache-2.0, and elkjs under EPL-2.0 or GPL-3.0. [dist/LICENSES.md](dist/LICENSES.md) gives
  each package's license.
