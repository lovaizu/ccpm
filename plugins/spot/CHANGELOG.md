# Changelog

## [Unreleased]

### Added

- When Claude Code asks you to choose in a turn that a comment or reply started, you answer on a card in that comment's thread, or in the terminal as before.
- When Claude Code asks for permission for a comment's or reply's work, as to edit a file, you allow or deny it on a card in that comment's thread, or in the terminal where it asks there too.
- PR in the page's header lets you comment on what your branch's pull request changes, and Claude Code commits and pushes each fix to it.
- An HTML file opens as it looks and works in your browser, and you comment on an element of it, such as a slide or a part of a diagram, by picking it with **Point**.
- When Claude Code's work on a comment or reply fails, or you interrupt Claude Code during it, its thread says so, and **Send again** there sends that comment or reply once more.
- While Claude Code works on a comment or reply, **Stop** beside **Resolve** in its thread stops that work, including a change that waits behind others, and the thread stays, saying you stopped it, with **Send again**.
- **Translate** shows a text file that isn't code in the page's language when the file is in the other of English and Japanese.

### Changed

- **Resolve** stops Claude Code's work on the thread too, and ends each of its open cards, so nothing is left waiting on a thread that's gone.
- The keys that send a comment or a reply show at the bottom right of its field, where a button to send shows when no key sends.
- spot needs Claude Code 2.1.341 or later, in place of 2.1.332, as the card for permission, the report of a comment's work in its thread, and **Stop** were tried on 2.1.341 and on no older version.

### Removed

- The page no longer shows text that says what its UI already shows, such as tooltips and the guidance in an empty pane.

## [0.2.0] - 2026-12-03

### Added

- With no file open, the plus at the top of the lane asks Claude Code a question, and its answer shows in a thread there.
- The file tree marks a new answer from Claude Code on its file and on each folder that holds it, so you notice it with the file closed and its folder folded.

### Changed

- Installing spot asks no questions, as spot no longer has the Address and Port options. To change the address of the page, set `SPOT_ADDRESS` under `env` in your Claude Code settings file.
- The page listens on a free port where another program uses port 7531, so spot runs in two repositories at once.

### Fixed

- Each thread shows only what Claude Code says about its own question. The answer to one question no longer shows in the thread of another, as when it comes back while Claude Code works on the other comment.
- A reply reaches Claude Code with its thread so far, so a short reply such as "yes" answers what the thread last asked.
- Inside a Docker Sandbox, `/spot:up` gives the `sbx port publish` command only where the page then opens from the host's browser. Where `SPOT_ADDRESS` sets an address that the host's browser can't reach, such as `127.0.0.1`, it says why and what to do.

## [0.1.0] - 2026-12-03

### Added

- `/spot:up` opens a page where you select lines of any file in your repository and send a comment on them to your Claude Code session.
- Each comment becomes a thread beside its lines, where Claude Code answers and you reply.
- The page shows the open file again each time it changes, so you see each fix with no reload.
- Claude Code answers your questions in the background, so you go on commenting while it works.
- Markdown files open rendered as GitHub renders them, and you comment on a block, a table cell, or a line of code.
- The page colors code by its language, follows your light or dark scheme, and shows its words in English or Japanese.
- The header shows the branch, its pull request, and the context in use, and lets you compact or clear the conversation.
- A press on spot's name shows its version and its licenses.
- `/spot:dn` stops the server, and the next `/spot:up` brings back your threads.
- Inside a Docker Sandbox, `/spot:up` gives the `sbx port publish` command that lets your host's browser reach the page.
