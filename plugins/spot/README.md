# spot

spot is a Claude Code plugin that lets you give feedback in your browser on what Claude Code made.

![On spot's page, clicking a paragraph of README.md opens the comment form beside it. The comment "Also say what happens when the folder is left out" starts a thread there. Claude Code's answer shows in the thread, and the new sentence shows on the page.](images/click-feedback.en.gif)

spot is in development: what it does may still change.

spot is for you when you hand Claude Code a large piece of work in your repository, such as a
Markdown document, HTML slides, or code, and would rather check the result later than watch the
terminal. With it, you get that work the way you want it by saying only what catches your eye.

## Non-goals

- spot doesn't edit files on the page: you say what to fix, and Claude Code makes the change.
- spot doesn't open a file that isn't text, such as a PDF, a PowerPoint file, or a standalone
  image: have Claude Code make slides and documents as HTML or Markdown.
- spot doesn't let anyone else comment: only you, on your machine, reach the page. For others'
  reviews, use the pull request.
- spot doesn't post your comments on the pull request: comments and their threads stay on the
  page, and only the fixes reach the pull request.
- spot doesn't review a pull request other than your branch's. To review another one, make a
  working tree for it, such as by `git worktree add <folder>` and then `gh pr checkout <number>` in
  that folder, and run `/spot:up` there.

## Requirements

- macOS or Linux: `uname` shows it.
- Claude Code 2.1.358 or later: `claude --version` shows it.
- Mods, the plugin hooks that `/spot:up` runs on, which Claude Code keeps on by default: in a
  folder with no mod, `claude plugin test` prints `no hooks module to load`.
- [Bun](https://bun.com/docs/installation) 1.4.5 or later, on the `PATH` of Claude Code:
  `bun --version` shows it.
- Git: `git --version` shows it.
- Optionally, [`gh`](https://cli.github.com/), to review the diff of your branch's pull request:
  `gh pr view` in your repository shows the pull request.

## Installation

```console
claude plugin marketplace add lovaizu/ccpm
claude plugin install spot@ccpm
```

Start Claude Code in your repository and run `/spot:up`. Its answer gives the address of spot's
page: open it as it is. When you're done, run `/spot:dn`. The next `/spot:up` opens the page
where you left off.

In a Docker Sandbox, the answer first gives a command that publishes the page's ports: run it
once on the host, then open the address in the host's browser.

In another kind of container, make ports 7531 to 7540 reachable from the host's `127.0.0.1` when
you create the container, such as with `-p 127.0.0.1:7531-7540:7531-7540` of `docker run`. Then set
`SPOT_ADDRESS` under [`env`](https://code.claude.com/docs/en/settings-reference#env) in a Claude
Code settings file, such as `~/.claude/settings.json`:

```json
{
  "env": {
    "SPOT_ADDRESS": "0.0.0.0"
  }
}
```

Outside a container, if something other than Docker Sandbox sets the variable `SANDBOX_NAME`, set
`SPOT_ADDRESS` to `127.0.0.1` the same way. After you set `SPOT_ADDRESS`, start a new session.

## Walkthrough

At the end, you have your project's README fixed as you meant and a question about its code
answered, each beside the line you pointed at. It took you two short comments and one pick on a
card, and you sent the second comment while Claude Code still worked on the first.

https://github.com/user-attachments/assets/cc42cdcd-117c-41b5-a0d2-9af978434c84

The video shows spot on tidy, the project described below, with Claude Code's real answers. The
steps below follow it up to the second answer. The video then goes on to a third comment on the
README, a comment on a pull request's diff, an element picked on a slide, and a file translated.

Your project, tidy, is a small Python tool. Its README gives the command that installs it, but
not the Python it needs. In Claude Code, in the project's folder, you run `/spot:up` and open the
address that it gives.

You pick `README.md` in the file list at the left, and it opens rendered. You press line 7 of
the file, the line on installing tidy with pip, and the comment form opens in the lane at the
right of the file, beside the line. You write what's missing and press Enter:

> Say here which Python tidy needs.

The thread shows **Doing**, and Claude Code first says there what it's doing. It doesn't guess a
Python version: it asks you on a card in the thread, and the thread shows **Done**:

> tidy declares no Python version anywhere, and its code runs on any Python 3. Which should line 7
> state?

You agree with what Claude Code recommends, so you pick **3.11 or later** on the card and press
**Send answer**. The thread shows **Doing** again, and line 7 changes on the page with no reload:

> tidy needs Python 3.11 or later. Install it with pip:

Claude Code says in the thread what it changed: line 7, and the same Python version in
`pyproject.toml`, so that pip enforces it. The thread still shows **Doing**, as Claude Code has yet
to commit the fix, but you don't wait for that. You open `src/tidy/cli.py`, press line 60, and send
your second comment:

> Why read the whole file at once?

Its thread shows **Doing** at once, as no other work is on that file, and its answer comes beside
line 60. The answer begins:

> It needs the whole text for two things: dropping blank lines at the end means knowing which lines
> come last, and `tidied == text` compares all of it to decide whether the file changes at all.

## How it works

You point at what catches your eye, say in a few words what to fix, and go on to the next place
without waiting. spot hands each comment to a Claude Code subagent that works on it in the
background, keeps the talk as a thread beside the place, and shows the file again each time it
changes.

### "Telling Claude Code which part you mean takes long, and it still guesses wrong."

You press the place on the page, or select a few words there, and spot sends Claude Code the file
and the line numbers in its source, even when the page shows the file rendered. So you write only
what's wrong. Where your comment leaves a choice open, Claude Code asks on a card in the thread
instead of guessing. With no file open, use the plus at the right of the page to ask Claude Code a
question about no particular file.

### "If you send the next comment without waiting, do the fixes get in each other's way?"

No. Claude Code takes the comments on one file one at a time, in the order you sent them, so two of
them never write over each other. It works on comments on different files side by side, and all
comments run apart from your session's work in the terminal.

### "Do you have to watch for the answers, or hunt for what changed?"

No. Each answer waits in the thread beside its place until you read it, and each thread shows
whether its work is waiting, doing, or done. After a fix, the answer says what changed, and Claude
Code commits the fix and pushes it to your branch. As your Claude Code permission settings require,
it asks for your permission on a card in the thread.

### "Do you give the same feedback again in each comment?"

No. Each comment's subagent starts with all that you and Claude Code said on the page before it, so
once you say how you want something done, the work on your later comments follows it. Your session
in the terminal gets that talk too. The page doesn't know what you said in the terminal: write what
matters from there once in a comment.

### "The source doesn't show how the result looks."

You review each file as its readers see it.

- **A Markdown file** opens rendered, with its tables and diagrams drawn as GitHub draws them.
- **An HTML file**, such as a slide deck, opens as your browser shows it, and you pick an element
  of it with **Point**, as with a browser's element picker.
- **A JSON file** opens as a document of headings, tables, and paragraphs.
- **Your branch's pull request** opens from **PR** in the page's header, with the diff of each file,
  and you comment on it as on a file. A changed HTML file shows there as your browser shows it, with
  an outline around what changed. One button under the header brings you to the next change, or gives
  the heading of the slide to turn to. **Source** has the diff of the lines, for a change that the
  page doesn't show, such as a deleted slide. Where a style changed, the page says that parts with no
  outline may look different too.
- **A file or a diff in the other language**, English or Japanese, shows its prose in the page's
  language once you press **Translate**. Your own Claude Code translates it, at a cost to your
  session, so no other service gets the text.

## Documentation

- [Changelog](CHANGELOG.md): what changed in each version, for after an update.
- [Product vision](PRODUCT.md): why spot is, and the user stories that it's built for.
- [Architecture strategy](ARCHITECTURE.md): how spot is built and tested, for one who changes it.
- [Issues](https://github.com/lovaizu/ccpm/issues): where you ask for help or report a fault.

## License

[MIT](LICENSE)

- The page in `dist/` holds the code of other packages, each under its own license, such as UI SDK
  under Apache-2.0 and elkjs under EPL-2.0 or GPL-3.0. [dist/LICENSES.md](dist/LICENSES.md) gives
  each package's license.
