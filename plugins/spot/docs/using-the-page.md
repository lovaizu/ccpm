# Using spot's page

This page is for you once you use [spot](../README.md): what the page can and can't do, by what you
do on it.

## Comment

- To ask about a few words, select them with the mouse on any view of a file. The comment form opens
  on them at once, and spot copies them to the clipboard, since the form takes the keys that copy.
- A comment keeps the line numbers that you saw when you sent it. While Claude Code still works on
  an earlier comment on the same file, its fix may add or remove lines and so move your place.
  Select words there rather than press the line, so that Claude Code can find the place by the words
  too.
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

### What Translate leaves as written

- Code, keys, diagrams, and math stay as written, and so does a part whose translation fails or
  doesn't fit its place.
- A diff whose two versions of the file pass 1 MiB together has no translation.
- Claude Haiku's work on a translation counts toward your session's cost, so nothing goes to it
  until you press **Translate**. Your browser keeps each translation, so Haiku translates a part
  only once for each language. Only a part that stayed as written may go to it again, when you press
  **Translate** after a reload.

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
  a file that it names through `../` doesn't load, and the part that uses that file is missing.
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
