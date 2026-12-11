# Changelog

## [Unreleased]

### Added

- Selecting words on a file opens the comment form on those words and copies them.
- The lane's arrow shows a pink dot where a new answer lies that way.
- Each comment shows **Waiting**, **Doing**, or **Done** in its thread and on its folded row.
- Each comment's work ends with a handover note in your session's conversation, without a turn: what you asked, what Claude Code changed, and what it left open.
- The header's model button sets the model that works on your comments: your session's, Opus, Sonnet, or Haiku.

### Changed

- A rendered Markdown file, a translated text file, and a Markdown file's diff fill the width of their pane.
- An answer in an open card counts as seen only once it shows on the page.
- Claude Code works on each comment and reply in the background at once, side by side across files and one at a time on each file, so none waits behind your session's turn.
- Claude Code works on each comment apart from your session's conversation, so write in the comment what it needs from the terminal.
- A reply goes to the subagent that worked on its comment, which goes on with what it already read and found, so a short reply such as "yes" answers what it last asked.
- Claude Code writes a first word in the thread at once, then the result, or a question on a card.
- A question to choose shows on its card alone, and your answer goes as a reply.

### Fixed

- The page stays where you scrolled it as Claude Code answers.
- The lane of threads keeps the width you drag its border to.
- Claude Code answers each comment in a few plain sentences again, on every version of Claude Code that spot supports.
- A change that waits behind another no longer shows as an error in the terminal.

## [0.3.0] - 2026-12-10

### Added

- When Claude Code asks you to choose while it answers a comment or a reply, you answer on a card in that comment's thread.
- When Claude Code asks for permission while it answers a comment or a reply, such as to edit a file, you allow or deny it on a card in that comment's thread.
- **PR** in the page's header lets you comment on your pull request's changes, and Claude Code pushes each fix to it.
- An HTML file opens as it works in your browser, and **Point** picks an element of it, such as a slide, for a comment.
- Where Claude Code's answer to a comment or a reply fails, or you stop or interrupt it, the thread says so, and **Send again** sends that comment or reply once more.
- **Stop** beside **Resolve** stops Claude Code's answer to the thread's comment or reply.
- Where a text file that isn't code is in English and the page in Japanese, or the other way round, **Translate** shows the file in the page's language.

### Changed

- Claude Code answers each comment or reply at once, in a few plain sentences, and one comment doesn't wait on another's answer.
- **Resolve** also stops Claude Code's work on the thread and closes its open cards.
- The keys that send a comment or a reply show at the bottom right of its field, or a send button where no key sends.
- spot needs Claude Code 2.1.341 or later, so update Claude Code if yours is older.

### Removed

- The page no longer shows text that says what its UI already shows, such as tooltips and the guidance in an empty pane.

## [0.2.0] - 2026-12-03

### Added

- With no file open, the plus at the top of the lane asks Claude Code a question and shows its answer in a thread.
- The file tree marks a new answer from Claude Code on its file and on each folder that holds it.

### Changed

- Installing spot asks no questions, so to change the page's address, set `SPOT_ADDRESS` under `env` in your Claude Code settings file.
- spot runs in two repositories at once, as the page takes a free port where port 7531 is in use.

### Fixed

- Each thread shows only Claude Code's answer to its own question.
- A short reply such as "yes" answers what its thread last asked.
- Inside a Docker Sandbox, `/spot:up` says what to do where `SPOT_ADDRESS` sets an address that the host's browser can't reach, such as `127.0.0.1`.

## [0.1.0] - 2026-12-03

### Added

- `/spot:up` opens a page where you select lines of any file in your repository and send a comment on them to your Claude Code session.
- Each comment becomes a thread beside its lines, where Claude Code answers and you reply.
- The page shows the open file again each time it changes, so you see each fix with no reload.
- You go on commenting while Claude Code answers in the background.
- Markdown files open rendered as GitHub renders them, and you comment on a block, a table cell, or a line of code.
- The page colors code by its language, follows your light or dark scheme, and shows its words in English or Japanese.
- The header shows the branch, its pull request, and the context in use, and lets you compact or clear the conversation.
- Pressing spot's name shows its version and its licenses.
- `/spot:dn` stops the server, and the next `/spot:up` brings back your threads.
- Inside a Docker Sandbox, `/spot:up` gives the `sbx port publish` command that lets your host's browser reach the page.
