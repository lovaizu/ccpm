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
- Claude Code 2.1.356 or later: `claude --version` shows it.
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

When you're done, run `/spot:dn`. The next `/spot:up`, in this session or a later one, opens the
page where you left off.

Claude also runs `/spot:up` when it asks you to review or try something on the page, and gives the
address with its request. To stop the page, you can also ask Claude, which then runs `/spot:dn`.

## Walkthrough

At the end, you have the README of your project fixed on the line you pointed at, after one comment
on that line and one answer on a card in its thread.

https://github.com/user-attachments/assets/cc42cdcd-117c-41b5-a0d2-9af978434c84

The video shows spot at work on tidy, the project below, with Claude Code's real answers. In it, you
send two more comments while Claude Code still works on the first. The steps below follow that first
comment from start to end.

Your project, tidy, is a small Python tool. Its README gives the command that installs it, but
not the Python it needs. In Claude Code, in the project's folder, you run `/spot:up` and open the
address that it gives.

You pick `README.md` in the file list at the left, and it opens rendered. You press line 7 of
the file, the line on installing tidy with pip, and the comment form opens in the lane at the
right of the file, beside the line. You write "Say here which Python tidy needs."

You press Enter, as in Claude Code's prompt and as the line under the field says. The comment
shows **Doing**, and Claude Code's first word on what it does comes in the comment's thread. Then
Claude Code asks on a card in the thread which Python line 7 should state, as tidy declares none,
and recommends 3.11 or later. The comment shows **Done**.

You agree with what Claude Code recommends, so you pick **3.11 or later** on the card and press
**Send answer**.

Claude Code fixes the README, and adds the same Python to `pyproject.toml` so that pip enforces it.
The page shows line 7 as "tidy needs Python 3.11 or later. Install it with pip:" with no reload, and
Claude Code says in the thread what it changed.

## How it works

You point at what catches your eye, right where you see it, say in a few words what to fix, and go
on to the next place without waiting. spot hands each comment to a Claude Code subagent that works
on it in the background, keeps the talk as a thread beside the place, and shows the file again each
time it changes.

### "Telling Claude Code which part you mean takes long, and it still guesses wrong."

You press the place on the page, and spot writes the file's path and the line numbers into the
prompt. Claude Code reads exactly the lines that you mean, and you write only what's wrong with
them. To comment on a file as a whole, press the plus at the top of the lane, the column of threads
at the right of the file.

To ask about a few words, select them with the mouse on any view of a file. The comment form opens
on them at once, and spot copies them to the clipboard, since the form takes the keys that copy.
The prompt gives the lines of your selection and the words themselves, so Claude Code answers about
those words alone.

With no file open, the plus at the top of the lane asks Claude Code a question on no file, and its
answer shows in a thread there. To see that thread again later, close the file that you have open.

### "The source doesn't show how the result looks."

You review each file as its readers meet it, and a comment on what you see still reaches Claude Code
with the source lines that it comes from.

- **A Markdown file** opens rendered, as GitHub renders it. You comment on a block, a diagram, a
  cell of a table, or words that you select.
- **An HTML file**, such as a slide deck or a diagram, opens as your browser shows it, and its
  links, buttons, keys, and slides work. To comment on an element, pick it with **Point** in the
  file's header, as you would with a browser's element picker. Esc turns **Point** off. To ask about
  words, select them, with no need for **Point**. [What an HTML file can't do on the
  page](#what-an-html-file-cant-do-on-the-page) says where this stops.
- **A JSON file** opens as a document: an object as a heading with its names and values, a list of
  records with the same fields and plain values as a table, any other list as bullets, and a long
  string as a paragraph. You comment on any part of it, and the prompt names the part's path too,
  such as `values[2]`. A `.json` file that isn't strict JSON, such as a `tsconfig.json` with
  comments, opens as code.
- **A file in the other language**, English or Japanese, opens as written, and so does its diff.
  **Translate** in its header shows its prose in the page's language, where it stands: the text of a
  Markdown or an HTML file, the comments and messages of a code file, and the sentences in a JSON or
  settings file. Code, keys, diagrams, and math stay as written, and so does a part whose
  translation fails or doesn't fit its place. A diff whose two versions of the file pass 1 MiB
  together has no translation. A comment on a translated part names the source lines that it comes
  from. Claude Haiku translates through your Claude Code, apart from your session's conversation and
  even while Claude Code is busy. It counts toward the session's cost, so nothing goes to it until
  you press **Translate**, and your browser keeps each translation, so Haiku translates a part only
  once for each language. Only a part that stayed as written may go to it again, when you press
  **Translate** after a reload.

### "Do you wait for one answer before you send the next comment?"

No. You send each comment as you find something, whatever your session is doing, and spot does the
queuing. Claude Code takes comments on different files, and questions on no file, side by side. It
takes the comments and replies on one file one at a time, in the order you sent them, so two changes
never write over each other.

When Claude Code needs your choice for a comment, it asks on a card in that comment's thread, and no
other comment waits for your answer. When it asks for permission for a comment's work, such as to
edit a file or to run a command, a card there lets you allow or deny it, and later comments on the
same file wait until you answer. To send comments without such stops, let Claude Code make those
edits without asking, by its own permission settings. Where the terminal shows the same request, the
first answer counts. A turn that you start in the terminal has no thread, so
you answer its questions and requests in the terminal alone.

### "Do you watch for the answers?"

No. Each answer waits in the thread beside its place until you read it, and each folded thread shows
**Waiting**, **Doing**, or **Done** and marks an answer that you haven't read. **Done** says that
Claude Code's turn on the comment ended, so open the thread to see whether it fixed the place, asks
you to choose, or failed. Each subagent writes only to the thread of its own comment.

Each message gives the conclusion and its reason in a few plain sentences in the language of your
comment, and names paths and code only when you ask. Once the file changes, Claude Code says what
now reads differently, then checks, commits, and pushes the change, and writes in the thread again
only where that fails.

A short reply such as "yes" answers what the thread last asked, as the reply goes to the subagent
that knows the thread. You also stop a comment's work from its thread and send the comment again
there. A thread whose work failed says so, so you never wait on a comment whose work has ended.

### "Do you give the same feedback again in each comment?"

No. Each subagent starts with all the talk on the page in your working tree before its comment, in
the threads you resolved too. So once you say in one thread how you want something done, such as
where a Japanese sentence takes its commas, the answers to your later comments follow it. A reply
brings its subagent what the other threads said since it last heard from the page.

The talk on the page stays as long as your working tree does, and nothing clears it by itself. For
each pull request to get feedback of its own, review each in a working tree of its own, such as one
that `git worktree add` makes.

### "Do the page and the terminal know of each other?"

The terminal knows the page. Each of your comments and replies, each message of a subagent, and a
note from each subagent on what it changed and what it left open come into your session, without a
turn of their own. So your session's work goes on, and when you next talk in the terminal, Claude
Code knows what you said on the page and what changed. spot tells it to leave the comments and the
changes of the subagents as they are. After `/clear`, or in a new session once you run `/spot:up`,
your session gets all the talk on the page again.

The page doesn't know what you said in the terminal. A subagent reads only what a comment on the
page needs, so each answer comes sooner and costs less. To bring a decision from the terminal to the
page, write it once in a comment or a reply, and the answers to your later comments follow it.

### "Can you review what your pull request changes?"

Yes. **PR** in the page's header lists the files that your branch's pull request changes, each with
its diff, a Markdown file rendered with its changes marked on it. You comment on added or removed
lines, or on blocks of the rendered file, as on a file, and Claude Code commits and pushes each fix
to the pull request. The diff of a JSON file opens as code.

The diff starts where GitHub's **Files changed** starts it, and ends at the files on your machine,
so the page shows each fix the moment Claude Code makes it, before it's pushed and with no reload.

### "Can you stop and go on later?"

Yes. Each thread that you haven't resolved stays on the page with its answers, and all the talk on
the page, in resolved threads too, stays in the folder `.spot/` at the top of your repository. That
folder keeps itself out of git. Where you resume the session by `claude --resume`, the server starts
again on the same address, and the page that you left open links to it again. A thread from an
earlier session, or from before a resume, takes no reply, so write what you'd reply as a new
comment.

### "Can someone else read your code through the page?"

No one on another machine can. spot's server listens on `127.0.0.1` alone, or, inside a Docker
Sandbox, behind ports that the command publishes to the host's `127.0.0.1` alone. It answers only
a request from the page at the address that `/spot:up` gave, carrying the random token after its
`#`. The token stays in your browser, never in a request's address.

Two things load from other sites: an image that a Markdown file shows from another site, as GitHub
shows it, and what an HTML file that you open names there, such as a slide framework, a Mermaid
script, or a web font. Neither request carries the token to those sites. The HTML file's scripts
run apart from the page, so they can't reach spot's server or the rest of your repository.

### "Does the page fit how you work?"

The comment and reply fields send by the keys of your Claude Code's prompt, including those that
your `~/.claude/keybindings.json` sets. The page starts in your system's light or dark. The model
that works on your comments is your session's until you pick another in the page's header, such as
where a result falls short or speed comes first. What you set on the page stays the same in every
repository. The file list shows a file made after the page opened once you reload the page.

### What an HTML file can't do on the page

- An element that a script in the file draws, such as a node of a Mermaid diagram or a slide that a
  framework builds, has no lines of its own in the source. When you pick it, the prompt names the
  lines of the nearest element that the source holds, such as the Mermaid block or the slide's
  section, so say in your comment which node or slide you mean, or select its text instead.
- Once Claude Code changes the file or a file that it uses, the page shows the new version at once,
  scrolled to where you were. A slide deck shows the same slide again where it keeps its slide in
  the address after `#`. A deck that keeps its slide only in its own script, such as reveal.js on
  its default settings, starts again at its first slide.
- The file loads what it names from other sites, such as a slide framework, a Mermaid script, or a
  web font, as your browser would. From your repository, it loads only the files of its own folder
  and the folders under it, so a file that it names through `../` doesn't load, and the part that
  uses that file is missing.

## Documentation

- [Changelog](CHANGELOG.md): for you after an update, the changes in each version.
- [Issues](https://github.com/lovaizu/ccpm/issues): where you ask for help or report a fault.

## License

[MIT](LICENSE)

- The page in `dist/` holds the code of other packages, each under its own license, such as UI SDK
  under Apache-2.0, and elkjs under EPL-2.0 or GPL-3.0. [dist/LICENSES.md](dist/LICENSES.md) gives
  each package's license.
