# spot

spot is a Claude Code plugin that lets you comment on any lines of any file in your repository, or
of the diff of your branch's pull request, from a page in your browser, and has Claude Code work on
each comment in the background, beside your session.

![On spot's page, README.md opens, clicking a paragraph opens a box beside it, and the feedback "Also say what happens when the folder is left out" starts a thread beside that paragraph. Claude Code's answer then shows in the thread, and the new sentence shows on the page.](images/click-feedback.en.gif)

spot is in development: what it does may still change.

spot is for you when you have Claude Code make a document or code in your repository and you review
what it made. With it, you point at the exact lines that your feedback is about, talk the fix
through in a thread beside them, give each piece of feedback once for every later comment, and see
the fix on the page once Claude Code makes it, without waiting for a pull request review, for Claude
Code to finish its turn in the terminal, or for one answer before you send the next comment.

You review an HTML file the same way, such as a slide deck or a diagram that Claude Code makes. It
opens as your browser shows it, and you point at an element of it as you see it. spot finds the
source lines of that element for you.

When Claude Code writes in English and you read Japanese, or the other way round, the page
translates the prose of any file or diff into the language that it shows, a code file's comments
included, so you review it without a browser translator.

## Non-goals

- spot doesn't review a pull request other than your branch's: make a working tree for the other
  one, such as by `git worktree add <folder>` and then `gh pr checkout <number>` in that folder, and
  run `/spot:up` there, so that the feedback on your branch doesn't steer the answers on it.
- spot doesn't post your comments on the pull request: the comments and their threads stay on the
  page, and only the fixes reach the pull request, as commits that Claude Code pushes.
- spot doesn't edit files on the page: Claude Code makes each change as you talk in the thread.
- spot doesn't let anyone else comment: only you, on your machine, reach the page. For others'
  reviews, use the pull request.
- spot doesn't add to its file list the files made after the page opened. Reload the page to see
  them.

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

The video shows spot at work on tidy, the project below, with Claude Code's real answers. The
steps below follow one comment from start to end.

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

spot hands each comment, with its file and lines and all the talk on the page before it, to a
Claude Code subagent that works on it in the background. spot keeps the talk as a thread beside the
lines, and shows the file again each time it changes.

### "Telling Claude Code which lines you mean takes long, and it still guesses wrong."

You select the lines on the page, and spot writes the file's path and the line numbers into the
prompt. Claude Code reads exactly the lines that you mean, and you write only what's wrong with
them. To comment on a file as a whole, press the plus at the top of the lane.

To ask about a few words, select them with the mouse on any view of a file. The comment form opens
on them at once, and spot copies them to the clipboard, since the form takes the keys that copy.
The prompt gives the lines of your selection and the words themselves, so Claude Code answers about
those words alone.

### "Can you ask Claude Code something before you open a file?"

Yes. With no file open, the plus at the top of the lane asks Claude Code a question on no file, and
its answer shows in a thread in that lane. Close the file to see those threads again.

### "Do you give the same feedback again in each comment?"

No. Each subagent starts with all the talk on the page in your working tree before its comment.
That talk holds each of your comments and replies and each of Claude Code's messages, each on its
file and lines, in the threads you resolved too. So once you say in one thread how you want
something done, such as where a Japanese sentence takes its commas, the answers to your later
comments follow it. A reply brings its subagent what the other threads said since it last heard
from the page.

The talk on the page stays as long as your working tree does, and nothing clears it by itself. For
each pull request to get feedback of its own, review each in a working tree of its own, such as one
that `git worktree add` makes.

### "Does Claude Code know what you've talked through in the session?"

Not what you said in the terminal. Each subagent starts with spot's guide to answering on the page,
the talk on the page, and your comment, and not with the conversation of your session. The
subagent reads only what a comment on the page needs, so each answer comes sooner and costs less.
To bring a decision from the terminal to the page, write it once in a comment or a reply, and the
answers to your later comments follow it, as they follow any talk on the page.

### "Do you tell your session again what you said on the page?"

No. Your session hears all the talk on the page. Each of your comments and replies and each
message of a subagent comes into your session in its own words the moment it shows on the page, and
each subagent ends with a note on what it changed and what it left open. These come in without a
turn of their own, so your session's work goes on, and when you next talk in the terminal, Claude
Code knows the talk on the page and what changed. After `/clear`, or in a new session once you run
`/spot:up`, your session gets all the talk on the page again. Your session knows that subagents
take the page's comments, so it doesn't take a comment on again or write over their changes.

### "Do you wait for one answer before you send the next comment?"

No. Each comment and reply goes to a subagent at once, whatever your session is doing. Claude Code
takes comments on different files, and questions on no file, side by side. It takes the comments
and replies on one file one at a time, in the order you sent them, so two changes never write over
each other. Each comment shows where its work stands on its folded row, so you see which are still
to come without opening each thread.

### "Do you read long reports in the thread?"

No. Each message gives the conclusion and its reason in a few plain sentences in the language of
your comment, and names paths and code only when you ask. Once the file changes, Claude Code says
what now reads differently, then checks, commits, and pushes the change, and writes in the thread
again only where that fails.

### "Does Claude Code's answer land in the right thread?"

Yes. Each subagent writes only to the thread of the comment that it works on, even while Claude
Code works on several comments. A reply goes to the subagent of its thread, which goes on with what
it already read and found, so a short reply such as "yes" answers what it last asked.

### "Do you go back to the terminal when Claude Code asks you to choose?"

No. When Claude Code needs your choice for a comment, it asks on a card in that comment's thread,
and your answer goes as a reply, so Claude Code goes on in the same thread. No other comment on the
file waits for your answer.

When Claude Code asks for permission for a comment's work, such as to edit a file or to run a
command, a card in that comment's thread lets you allow or deny it. Where the terminal shows the
same request, the first answer counts.

A turn that you start in the terminal has no thread, so you answer its questions and requests in
the terminal alone.

### "What if the work on a comment fails, or you want it to stop?"

You stop a comment's work from its thread, and you send the comment again there. The thread shows
that the work failed and why, or that you stopped it, so you never wait on a comment whose work has
ended.

### "Can you review what a pull request changes?"

Yes. **PR** in the page's header lists the files that your branch's pull request changes, each with
its diff, a Markdown file rendered with its changes marked on it. You comment on added or removed
lines, or on blocks of the rendered file, as on a file. Claude Code learns which side of the diff
you mean and that the comment is on the pull request, so it commits and pushes each fix to the pull
request.

### "Does the diff show what the pull request holds?"

Yes, and each fix not yet pushed. The diff starts where GitHub's **Files changed** starts it, and
ends at the files on your machine, so the page shows each fix the moment Claude Code makes it, with
no reload.

### "Can you review a Markdown file as it reads?"

Yes. A Markdown file opens rendered, as GitHub renders it. There you comment on a block, a cell of a
table, or words that you select, and the prompt names the source lines it comes from.

### "Can you review a JSON file as it reads?"

Yes. A JSON file opens as a document, whatever its shape:

- A nested object shows as a heading with its names and values.
- A list of records with the same fields and plain values shows as a table.
- Any other list shows as a bulleted list.
- A long string shows as a paragraph.

You comment on any part of the document. The prompt names the part's path in the JSON, such as
`values[2]`, beside its source lines, so Claude Code changes the very part that you mean.

A `.json` file that isn't strict JSON, such as a `tsconfig.json` with comments, opens as code. The
diff of a JSON file opens as code too.

### "Can you review a Japanese file on an English page, or the other way round?"

Yes, a file of any kind, and its diff, unless the diff's two versions of the file pass 1 MiB
together. Each opens as written, and **Translate** in its header shows its prose in the page's
language, where it stands:

- In a rendered Markdown file, the paragraphs, headings, list items, and table cells. Code,
  diagrams, math, and blocks of raw HTML stay as written.
- In a JSON or settings file, the values and comments that a person reads as sentences. Keys and
  every other value stay as written.
- In a code file, the comments and each string that a person reads as sentences, such as an error
  message. The code stays as written.
- In an HTML file as your browser shows it, the text that it draws, such as a slide's, even where a
  script in the file draws it. Code blocks, math, form fields, and the labels of a diagram drawn as
  SVG, such as Mermaid's, stay as written.

A comment on a translated part names the source lines it comes from, so Claude Code reads what you
read in the words of the file.

You pick who translates, Claude Sonnet or Claude Haiku, with the button beside **Translate**, and
Sonnet does until you pick. Sonnet's translation reads more naturally, and Haiku's costs about a
sixth as much. By either, the page shows each part the moment it's translated, so you start at the
top while the rest comes. The table is for an English document of about 12,000 words, put into
Japanese on the page: each cost comes from one trial, and each wait from three.

| Model | Cost | First part shown | Whole document shown |
| --- | --- | --- | --- |
| Claude Sonnet | about $0.49 | after 1.1 to 1.4 seconds | after 22 to 33 seconds |
| Claude Haiku | about $0.08 | after 1.4 to 1.9 seconds | after 20 to 21 seconds |

The model reads the whole file with each part, so that each sentence says who does what, even where
the original says only "it" or "this" for them. Whichever model you pick, Sonnet lists the names
that the file's things take in the translation, so that each keeps one name. That list is about
$0.05 of Haiku's cost in the table.

The translation runs through your Claude Code, apart from the session's conversation, so it comes
even while Claude Code is busy, and your conversation never holds it. Its cost counts toward the
session's, so nothing goes to the model until you press **Translate**. Your browser keeps what each
model translated, so when the file changes, only the parts whose own text changed go again, and the
rest reads as before.

A part whose translation fails, or doesn't fit its place in the file, stays as written. In a view by
source lines, a translation that doesn't fit leaves only its own line as written, or in a JSON file
at times the lines around it too, and the page shows a notice of it. Such a part may go again, at
its cost, when you press **Translate** after a reload.

### "Can you review an HTML file as it looks?"

Yes. An HTML file opens as your browser shows it, with its own styles, scripts, and images from your
repository, and it works as it does there: its links, buttons, keys, and a slide framework's
controls respond as usual, so you still turn a deck's slides as you always do.

To comment on an element of the file, such as a slide or a part of a diagram, pick it with
**Point** in the file's header, as you would with a browser's element picker. Esc turns **Point**
off. The prompt names the source lines of what you clicked, so the thread and the fix go as on
lines of text.

Once Claude Code changes the file or a file that it uses, the page shows the new version at once,
scrolled to where you were. A slide deck shows the same slide again where it keeps its slide in the
address after `#`. A deck that keeps its slide only in its own script, such as reveal.js on its
default settings, starts again at its first slide.

To ask about words in the file, select them with the mouse, with no need for **Point**.

An element that a script in the file draws, such as a node of a Mermaid diagram or a slide that a
framework builds, has no lines of its own in the source. When you click it, the prompt names the
lines of the nearest element that the source holds, such as the Mermaid block or the slide's
section, so say in your comment which node or slide you mean, or select its text in place of a
click.

The file loads what it names from other sites, such as a slide framework, a Mermaid script, or a
web font, as your browser would. From your repository, it loads only the files of its own folder
and the folders under it, so a file that it names through `../` doesn't load, and the part that
uses that file is missing. For what keeps its scripts away from spot's server and the rest of
your repository, see
[how spot keeps others from reading your code](#can-someone-else-read-your-code-through-the-page).

### "Does the page fit how you work?"

The comment and reply fields send by the keys of your Claude Code's prompt, including those that
your `~/.claude/keybindings.json` sets. The page starts in your system's light or dark. The model
that works on your comments is your session's until you pick another in the page's header, such as
where a result falls short or speed comes first.

### "What stays after a reload or `/spot:dn`?"

Each thread that you haven't resolved stays on the page with its answers, and all the talk on the
page, in resolved threads too, stays in the folder `.spot/` at the top of your repository. That
folder keeps itself out of git. What you set on the page stays the same in every repository. Where
you resume the session by `claude --resume`, the server starts again on the same address, and the
page that you left open links to it again. A thread from before the resume takes no reply, so write
what you'd reply as a new comment.

### "Can someone else read your code through the page?"

No one on another machine can. spot's server listens on `127.0.0.1` alone, or, inside a Docker
Sandbox, behind ports that the command publishes to the host's `127.0.0.1` alone. It answers only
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
