# spot

spot is a plugin that lets you give feedback in your browser on what Claude Code made.

![On spot's page, README.md opens, clicking a paragraph opens a box beside it, and the feedback "Also say what happens when the folder is left out" starts a thread beside that paragraph. Claude Code's answer then shows in the thread, and the new sentence shows on the page.](images/click-feedback.en.gif)

spot is in development: what it does may still change.

spot is for you when you hand Claude Code a good chunk of work in your repository, such as a
document in Markdown, slides in HTML, or code, and would rather look at the result later than watch
the terminal. With it, you get what Claude Code made into the state you want by saying only what
catches your eye.

spot opens any text file of your Git repository, or the diff of your branch's pull request, on a
page in your browser. There you point at what catches your eye and say in a few words what Claude
Code is to fix. You send one piece of feedback after another without waiting for an answer, and you
see each fix on the page. Claude Code also commits each fix and pushes it to your branch.

## Non-goals

- spot doesn't edit files on the page: you say what to fix, and Claude Code makes the change.
- spot doesn't open a file that isn't text, such as a PDF, a PowerPoint file, or an image of its
  own: have Claude Code make slides and documents as HTML or Markdown.
- spot doesn't let anyone else comment: only you, on your machine, reach the page. For others'
  reviews, use the pull request.
- spot doesn't post your comments on the pull request: the comments and their threads stay on the
  page, and only the fixes reach the pull request, as commits that Claude Code pushes.
- spot doesn't review a pull request other than your branch's: make a working tree for the other
  one, such as by `git worktree add <folder>` and then `gh pr checkout <number>` in that folder, and
  run `/spot:up` there, so that the feedback on your branch doesn't steer the answers on it.

## Requirements

- macOS or Linux: `uname` shows it.
- Claude Code 2.1.358 or later: `claude --version` shows it.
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

Start Claude Code in your repository and run `/spot:up`. Open the address that its answer gives
as it stands, with `127.0.0.1`, not `localhost`, as the server answers at that address alone.
spot's server listens on the first free port from 7531 to 7540, or, where all ten are in use, on
a free port that the system gives, so each page that you run at once has a port of its own.

When you're done, run `/spot:dn`. The next `/spot:up`, in this session or a later one, opens the
page where you left off.

Claude also runs `/spot:up` when it asks you to review or try something on the page, and gives the
address with its request. To stop the page, you can also ask Claude, which then runs `/spot:dn`.

If Claude Code's environment holds the variable `SANDBOX_NAME`, which sbx sets to the sandbox's
name, spot takes the session as one inside a Docker Sandbox (sbx). Until you publish the page's
port to the host, the answer first gives one command that publishes ports 7531 to 7540. Run it once
in a terminal on the host, then open the address in the host's browser. Each page that you start in
that sandbox afterwards opens in the host's browser with no further command. For a page on a port
that the system gives, the answer gives the command that publishes that port alone.

Where something other than sbx sets `SANDBOX_NAME`, or Claude Code runs in another kind of
container, set the address that spot's server listens on as `SPOT_ADDRESS` under
[`env`](https://code.claude.com/docs/en/settings-reference#env) in a settings file of Claude Code,
such as `~/.claude/settings.json`: `0.0.0.0` in a container, or `127.0.0.1` outside one.

```json
{
  "env": {
    "SPOT_ADDRESS": "0.0.0.0"
  }
}
```

In a container, also make ports 7531 to 7540 reachable from the host's `127.0.0.1` once, as you
make the container, such as by `-p 127.0.0.1:7531-7540:7531-7540` of `docker run`. A page on a
port that the system gives isn't reachable from the host.

Then start a new session and run `/spot:up`. In a container, open the address in the host's
browser.

## Walkthrough

At the end, you have the README of your project fixed as you meant and two questions about the
project answered, each beside the line you pointed at. It took you three short comments and one
pick on a card, and you sent the last two comments while Claude Code still worked on the first.

https://github.com/user-attachments/assets/cc42cdcd-117c-41b5-a0d2-9af978434c84

The video shows spot at work on tidy, the project below, with Claude Code's real answers. The steps
below follow it up to the third answer. After that, the video goes on to a comment on a pull
request's diff, an element picked on a slide, and a file translated.

Your project, tidy, is a small Python tool. Its README gives the command that installs it, but
not the Python it needs. In Claude Code, in the project's folder, you run `/spot:up` and open the
address that it gives.

You pick `README.md` in the file list at the left, and it opens rendered. You press line 7 of
the file, the line on installing tidy with pip, and the comment form opens in the lane at the
right of the file, beside the line. You write what's missing and press Enter:

> Say here which Python tidy needs.

The comment shows **Doing**, and Claude Code's first word on what it does comes in the comment's
thread. tidy declares no Python version, so Claude Code doesn't guess one. It asks you on a card in
the thread, and the comment shows **Done**:

> tidy declares no Python version anywhere, and its code runs on any Python 3. Which should line 7
> state?

You agree with what Claude Code recommends, so you pick **3.11 or later** on the card and press
**Send answer**. The thread shows **Doing** again, and line 7 changes on the page with no reload:

> tidy needs Python 3.11 or later. Install it with pip:

Claude Code says in the thread what it changed, the same Python in `pyproject.toml` included, so
that pip enforces it. The thread still shows **Doing**, as Claude Code has yet to commit the fix,
but you don't wait for that. You open `src/tidy/cli.py`, press line 60, and send your second
comment:

> Why read the whole file at once?

It shows **Doing** at once, as no other work is on that file, and its answer comes beside line 60.
The answer begins:

> It needs the whole text for two things: dropping blank lines at the end means knowing which lines
> come last, and `tidied == text` compares all of it to decide whether the file changes at all.

Back in `README.md`, line 7's thread still shows **Doing**. You press line 18, the command
`tidy notes.txt`, and send your third comment:

> Does this work on a whole folder too?

It shows **Waiting**, as Claude Code is still on your first comment on the same file. Once that one
shows **Done**, this one starts by itself, and its answer comes beside line 18:

> No: tidy only takes files, and given a folder it stops with an error, as it opens each path as a
> file. To cover a folder, pass its files from the shell, such as `tidy docs/*.md`.

## How it works

You point at what catches your eye, right where you see it, say in a few words what to fix, and go
on to the next place without waiting. spot hands each comment to a Claude Code subagent that works
on it in the background, keeps the talk as a thread beside the place, and shows the file again each
time it changes.

### "Telling Claude Code which part you mean takes long, and it still guesses wrong."

You press the place on the page, or select a few words there, and spot writes the file's path, the
line numbers, and the words you selected into the prompt. So you write only what's wrong, and Claude
Code knows where. If your comment leaves a choice open, Claude Code asks on a card in the thread
instead of guessing.

A comment can also be on a file as a whole, by the plus at the top of the lane, the column of
threads at the right of the file. With no file open, the same plus asks Claude Code a question on no
file.

### "If you send the next comment without waiting, do the fixes get in each other's way?"

No. spot queues your comments by file. Claude Code takes the comments on one file one at a time, in
the order you sent them, so two of them never write over each other in that file. It takes comments
on different files side by side, and all of them apart from what your session does in the terminal.

A card that asks for your choice holds up no other comment. Only a card that asks for permission,
such as to edit a file, holds up the later comments on the same file until you answer it. Claude
Code asks for it by its own permission settings, so where they allow the edit, no such card comes.

### "Do you have to watch for the answers, or hunt for what changed?"

No. Each answer waits in the thread beside its place until you read it. Each folded thread shows
**Waiting**, **Doing**, or **Done**, and marks an answer that you haven't read. After a fix, the
answer says what now reads differently. Each answer takes a few plain sentences in the language of
your comment, and a thread whose work failed says so. Once you're happy with the place, **Resolve**
takes its thread off the page.

### "Do you give the same feedback again in each comment?"

No. Each comment's subagent starts with all that was said on the page before it, in the threads you
resolved too. So once you say in one thread how you want something done, such as where a Japanese
sentence takes its commas, the answers to your later comments follow it.

Your session in the terminal gets the same talk, so you can go on there about what you said on the
page. The other way round, the page doesn't know what you said in the terminal: write what matters
from there once in a comment.

### "The source doesn't show how the result looks."

You review each file as its readers meet it, and a comment on what you see still reaches Claude Code
with the source lines that it comes from.

- **A Markdown file** opens rendered, with its tables and diagrams drawn as GitHub draws them.
- **An HTML file**, such as a slide deck, opens as your browser shows it, and its links, buttons,
  keys, and slides work. You pick an element of it with **Point** in the file's header, as with a
  browser's element picker.
- **A JSON file** opens as a document: you read headings, tables, and paragraphs in place of
  braces and quotes.
- **Your branch's pull request** opens by **PR** in the page's header, each file that it changes
  with its diff, and a Markdown file's diff rendered. You comment on added or removed lines, or on
  blocks of the rendered file, and see each fix in the diff before it's pushed.
- **A file or a diff in the other language**, English or Japanese, shows its prose in the page's
  language once you press **Translate**, down to the comments of a code file. Your session's
  Claude Code translates it with Claude Sonnet or Claude Haiku, as you pick, so no other service
  gets the text.

### "Can someone else read your code through the page?"

No one on another machine can. spot's server listens on `127.0.0.1` alone, or, inside a Docker
Sandbox, behind ports that the command publishes to the host's `127.0.0.1` alone. It hands out the
page itself without a secret, but your repository's files only with one. The page sends the random
token after the `#` of the address that `/spot:up` gave, never in a request's address. An HTML file
that you open loads by an address with a key that opens only its folder and the folders under it.

Two things load from other sites: an image that a Markdown file shows from another site, as GitHub
shows it, and what an HTML file that you open names there, such as a slide framework, a Mermaid
script, or a web font. Neither request carries the token to those sites. The HTML file's scripts
run apart from the page, so they can read neither the page nor a file of your repository outside
that folder and the folders under it.

## Documentation

- [Using spot's page](docs/using-the-page.md): for you once you use spot, what each view of a file
  can and can't do, and how to go on after a stop.
- [Changelog](CHANGELOG.md): for you after an update, the changes in each version.
- [Issues](https://github.com/lovaizu/ccpm/issues): where you ask for help or report a fault.

## License

[MIT](LICENSE)

- The page in `dist/` holds the code of other packages, each under its own license, such as UI SDK
  under Apache-2.0, and elkjs under EPL-2.0 or GPL-3.0. [dist/LICENSES.md](dist/LICENSES.md) gives
  each package's license.
