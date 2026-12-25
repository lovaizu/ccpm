# Using spot's page

This page is for you once you use [spot](../README.md): what the page can and can't do, by what you
do on it.

## Comment

- To ask about a few words, select them with the mouse on any view of a file. The comment form opens
  on them at once, and spot copies them to the clipboard, since the form takes the keys that copy.
- The comment and reply fields send by the keys of your Claude Code's prompt, including those that
  your `~/.claude/keybindings.json` sets.

## Follow the answers

- **Done** says that Claude Code's turn on the comment ended, so open the thread to see whether it
  fixed the place, asks you to choose, or failed.
- A short reply such as "yes" answers what the thread last asked, as the reply goes to the subagent
  that knows the thread. The reply also brings it what the other threads said since.
- You can stop a comment's work from its thread and send the comment again there.
- After a change, Claude Code checks, commits, and pushes it, and writes in the thread again only
  where that fails.
- Where the terminal shows the same permission request as a card, the first answer counts. A turn
  that you start in the terminal has no thread, so you answer its questions and requests there.
- The model that works on your comments is your session's until you pick another in the page's
  header, such as where a result falls short or speed comes first.
- What you set on the page, such as the model, stays the same in every repository.

## Review a pull request

- The diff starts where GitHub's **Files changed** starts it, and ends at the files on your machine,
  so it holds each fix the moment Claude Code makes it.
- All that you say on the page holds for every later comment in the same working tree. For each pull
  request to get feedback of its own, review each in a working tree of its own, such as one that
  `git worktree add` makes.

## Read a file

- The file list shows a file made after the page opened once you reload the page.
- A comment on a part of a JSON file names the part's path too, such as `values[2]`. A `.json` file
  that isn't strict JSON, such as a `tsconfig.json` with comments, opens as code, and so does the
  diff of any JSON file.

### Which model translates

You pick who translates, Claude Sonnet or Claude Haiku, with the button beside **Translate**, and
Sonnet does until you pick. Sonnet's translation reads more naturally, and Haiku's costs about a
sixth as much. By either, the page shows each part the moment it's translated, so you start at the
top while the rest comes. The table is for an English document of about 12,000 words, put into
Japanese on the page: each cost comes from one trial, and each wait from three.

| Model | Cost | First part shown | Whole document shown |
| --- | --- | --- | --- |
| Claude Sonnet | about $0.49 | after 1.1 to 1.4 seconds | after 22 to 33 seconds |
| Claude Haiku | about $0.08 | after 1.4 to 2.4 seconds | after 20 to 22 seconds |

The model reads the whole file with each part, so that each sentence says who does what, even where
the original says only "it" or "this" for them. Whichever model you pick, Sonnet lists the names
that the file's things take in the translation, so that each keeps one name. That list is about
$0.05 of Haiku's cost in the table.

The translation runs through your Claude Code, apart from the session's conversation, so it comes
even while Claude Code is busy, and your conversation never holds it. Its cost counts toward the
session's, so nothing goes to the model until you press **Translate**. Your browser keeps what each
model translated, so when the file changes, only the parts whose own text changed go again, and the
rest reads as before.

### What Translate leaves as written

- Code, keys, diagrams, and math stay as written.
- At times the model leaves out some parts. The page asks for them once more by itself, so they come
  a little later than the rest, and add to the cost. A part that the model leaves out again stays as
  written.
- A part whose translation fails, or doesn't fit its place in the file, stays as written too. In a
  view by source lines, that's only its own line, or the lines that its sentences wrap over, and the
  page shows a notice of it.
- A part that stays as written may go again, at its cost, when you press **Translate** after a
  reload.
- A diff whose two versions of the file pass 1 MiB together has no translation.

### What an HTML file can't do on the page

- An element that a script in the file draws, such as a node of a Mermaid diagram or a slide that a
  framework builds, has no lines of its own in the source. When you pick it, the prompt names the
  lines of the nearest element that the source holds, such as the Mermaid block or the slide's
  section, so say in your comment which node or slide you mean, or select its text instead.
- Once Claude Code changes the file or a file that it uses, the page shows the new version at once,
  scrolled to where you were. A slide deck shows the same slide again where it keeps its slide in
  the address after `#`. A deck that keeps its slide only in its own script, such as reveal.js on
  its default settings, starts again at its first slide.
- From your repository, the file loads only the files of its own folder and the folders under it, so
  a file that it names through `../` doesn't load, and the part that uses that file is missing. The
  same goes for a hidden file or folder, such as `.env`, and for a key or certificate, such as a
  `.pem` file.
- **Point** stays on until you press it again or press Esc. Selecting words needs no **Point**.

## Stop and go on later

- Each thread that you haven't resolved stays on the page with its answers. All the talk on the
  page, in resolved threads too, stays in the folder `.spot/` at the top of your repository, which
  keeps itself out of git, for as long as the working tree does.
- Where you resume the session by `claude --resume`, the server starts again on the same address,
  and the page that you left open links to it again.
- A thread from an earlier session, or from before a resume, takes no reply, so write what you'd
  reply as a new comment.
- After `/clear`, or in a new session once you run `/spot:up`, your session in the terminal gets all
  the talk on the page again.
