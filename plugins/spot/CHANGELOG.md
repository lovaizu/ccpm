# Changelog

## [Unreleased]

### Added

- In your pull request's view, a changed HTML file shows as your browser shows it, with an outline around what changed and a button that brings you to the next change. **Source** still has the diff of the lines.

## [0.9.0] - 2026-12-29

### Changed

- What you're writing, such as a comment or your picks on a card, now stays as you open another file.
- Where a file can't be read, its threads and what you're writing in them stay beside it.
- Turning **Translate** off and on again asks again for the parts that didn't get a whole translation.
- The file list, files, and diffs open sooner.

### Fixed

- The page stays where you scrolled it as you open a comment, send it, and get its answer, and the card shows where you're looking, also as it grows with what you write or a long answer.
- What you're reading stays in place as Claude Code adds or removes lines in a part of the file that you scrolled past.
- A comment on text that you selected in a long table opens beside its row, no longer at the table's top.
- While `gh` is slow to name your pull request, the context used no longer waits for it.
- Where spot can't write in `.spot/`, the page says why and shows nothing that it didn't save.
- A worker's answer no longer vanishes without a word when spot's server refuses it, and spot sends it again when the server didn't reply.
- A setting that you change in one session no longer undoes one that you changed in another.
- `claude --resume` now starts spot's page again at the same address.

## [0.8.0] - 2026-12-26

### Added

- The button beside **Translate** picks who translates, Claude Sonnet or Claude Haiku, and Sonnet does until you pick.
- The button at the top left of the file list hides it and shows it again, so the open file gets its room, and the page keeps your choice.
- The button at the top right of the file list expands all its folders at once, then collapses them.

### Changed

- A translation reads more naturally and keeps one name for each thing through the file.
- **Translate** shows a turning ring while translations are on their way.
- **Translate** costs more by Sonnet: about $0.49 for a document of about 12,000 words, against about $0.08 by Haiku.
- A file that you translated before the update goes to the model again when you press **Translate**.
- spot needs Claude Code 2.1.358 or later, so update Claude Code if yours is older.
- An HTML file on the page no longer loads the hidden files and folders in its folder, such as `.env` and `.git`, or keys and certificates, such as `.pem` files.

### Fixed

- A rendered Markdown file shows prices such as $5 and $10 as text, no longer as math.
- When an earlier comment's fix moves the file's lines, your next comment still shows and lands on the part you picked.
- While Claude Code works on your comment, its thread no longer shifts: sideways as a scrollbar comes and goes, or up and down as the work starts and ends.
- The first lines of a code file keep their colors on a busy computer.

## [0.7.0] - 2026-12-23

### Changed

- **Translate** shows the prose of any file and diff in the page's language, such as a code file's comments, a JSON file's descriptions, or an HTML file's text.
- A plain-text file on **Translate** shows as its numbered lines, no longer as paragraphs on a sheet.
- spot needs Claude Code 2.1.356 or later, so update Claude Code if yours is older.

## [0.6.0] - 2026-12-21

### Added

- A JSON file opens as a document, and a comment on any part of it names the part's path in the JSON.

## [0.5.0] - 2026-12-20

### Added

- spot's tabs show spot's pink icon, so you find them among your other tabs.
- Claude Code follows the feedback you gave in any thread on the page, resolved ones too, in every later comment.
- Claude starts spot's page when it asks you to check something there, and stops it when you ask.

### Changed

- The terminal's session knows each comment, reply, and answer on the page as it comes, and all of them again after `/clear`, or in a new session once you run `/spot:up`.

### Fixed

- Pressing a line of a pull request's diff opens its comment form each time, even while a thread's reply box holds the cursor.

## [0.4.0] - 2026-12-13

### Added

- Selecting words on a file opens the comment form on those words and copies them.
- The lane's arrow shows a pink dot where a new answer lies that way.
- Each comment shows **Waiting**, **Doing**, or **Done** in its thread and on its folded row.
- When you next talk in the terminal, Claude Code knows what your comments asked and what their work changed.
- The header's model button sets the model that works on your comments: your session's, Opus, Sonnet, or Haiku.

### Changed

- The page takes the first free port from 7531 to 7540, so in a sandbox or a container you publish those ports once for every page you run at once.
- A rendered Markdown file, a translated text file, and a Markdown file's diff fill the width of their pane.
- A Markdown file's diff shows a rewritten paragraph, heading, or list item once and marks the words added and removed in it.
- An answer in an open card stays marked as new until it shows on the page.
- Claude Code answers comments on different files at once, apart from your session, so write in each comment what it needs from the terminal.
- A reply carries on from what Claude Code already found for its comment.
- Claude Code writes a first word in the thread at once, then the result or a question, which shows only on its card.
- spot needs Claude Code 2.1.345 or later, so update Claude Code if yours is older.

### Fixed

- A comment that Claude Code works on across `/spot:dn` and `/spot:up` keeps its answers and shows how its work really ended.
- **Stop** and **Resolve** stop Claude Code's work on a comment even right after you send it.
- The file list and the other things that the page asks for no longer stay loading now and then.
- A folder in the file tree marks the unresolved threads and new answers it holds only while it's closed.
- The page stays where you scrolled it as Claude Code answers.
- The lane of threads keeps the width you drag its border to.
- Claude Code's answers keep to a few plain sentences on each Claude Code version that spot supports.
- A fix that waits for another no longer shows an error in the terminal.
- A new message in an open thread keeps your selection and the images and diagrams already shown.
- The comment form keeps its caret and the text your input method is still converting as the file changes.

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
