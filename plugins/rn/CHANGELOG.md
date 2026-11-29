# Changelog

## [0.13.0-rc.2] - 2026-11-29

### Changed

- rn first asks what you've already settled of what you want to do or try, and how, then settles the rest with you in talk, one question at a time with its recommendation: the goal, the parts it takes, and what each part's best practice leaves open, looking up each fact itself. It keeps only the decisions that the goal can't do without.
- rn asks nothing that your request, your issue, or your repository already says: a request whose result is settled takes few questions.
- rn names each file it changes with what changes in it, and asks which new things you want to see as soon as they're made, waiting for your word on each before it makes what rests on it.
- rn first settles with you the language it talks in and the one it writes your work in, and keeps both as decisions, so every conversation that picks the work up talks in yours.
- rn tells you only what the work does for what you need, never how it's made, so its reports hold no maker's words such as tests and errors.
- rn answers your question with why, and changes nothing until you ask for a change.
- rn keeps each decision of your talk in a line, so no conversation asks it again.
- rn works on the branch you start it on, and asks you what to do where that branch isn't one for the work, such as the default branch. It makes a branch or a worktree only when you ask for one.
- On a cancel, rn asks what goes, and removes only what you confirm.
- A part that no best practice fits is made by the general kind, which holds what every part needs: who uses it and for what, nothing more than that needs, a check agreed before it's made, the form its reader takes, and no disagreement with your repository. It takes the place of the light kind. For a part of a kind with no best practice, rn first proposes making one, kept in your repository at `.rn/best-practices/<kind>/`, which rn reads before its own.
- rn makes each part from what you agreed to at the start, without asking you about each part's shape. Each best practice names what a part rests on as what it is, such as who it's for, never as another document, so a one-line fix needs no design document first.
- rn commits and pushes once each purpose ends, such as a part made or a try handed over, each commit in the shape of your repository's, and opens its draft pull request in the shape of your recent ones.
- rn keeps what you're after as an opportunity solution tree, a small request one branch and a large one many, with no means in it. The solution it aims at carries the assumptions that you test once it's in your hands, and rn names each one at the hand-over.
- rn's first task puts each part of what you get in its place, in the shape it ends in, with each piece that a later task makes marked `TODO:`. Each task after it fills its pieces, so what you meet first, such as the README, leads what's built under it, each task's end passes your repository's checks, and the marks left show what's missing. rn hands nothing over while a `TODO:` that the work added is left.
- On a stop, rn commits and pushes what a role left half made as work in progress, and goes on from it on `/rn:up`.
- rn numbers each task in the order it plans them, and keeps each task's Rounds under `.rn/<work>/tasks/<id>/`, numbered in the order made, and each task completed or canceled in `closed.json`, so the folders read in order with no encoded path in their names.
- After you update rn, `/rn:up` brings the work that an earlier version left into the new one before it goes on: it takes each change between the two versions that the work hasn't taken, asking you what's yours, so the work goes on as the new rn would have made it and never gets stuck on records the new version reads differently.
- rn plans the tasks back from the solution it aims at, and adds and drops them as the work shows what that solution takes. Each time a task is done, it tells you what's left and each change to the plan with why, in place of a count such as `（1/3）`.
- rn takes nothing its AI roles hand back at face value, as each sees only its task: it reads every Round and what was made itself, and judges by your words.
- `/rn:up` finds the work it goes on with from the branch and its pull request, and asks which only where more than one fits.
- An architecture that rn makes settles each decision that the product's kind commonly settles and its purpose needs, such as state management for a web frontend or database migrations for a web API, as rn finds them in widely accepted guides and real examples, and keeps with each decision whose options it compared why each other option lost, so the developers don't each go their own way.
- Where AI evaluators still find something after two tries, rn mends it or leaves it on its own, and asks you only where the mend would change something you decided.

### Fixed

- Where a mend can't be made as asked, such as a problem that lies in another part, rn's fixer says so for rn to weigh, in place of ending as if it mended it.
- rn's review of its pull request names each finding where it lies, a line, the title or description, or what's missing, and says what it couldn't read.
- A role's end moves on only the work that the role served, so work in another worktree, a work ended, or one an earlier rn left in the repository never stops it or gets committed half written.
- rn removes the folders it tries a deliverable in once the try is over, and on a cancel.

### Removed

- The work's own best practices in `.rn/best-practices/`, which nothing let you reach.

## [0.12.0] - 2026-11-27

### Changed

- rn pushes its work to GitHub as it goes, so nothing stays only on your computer.
- Where AI evaluators still find something after two tries, rn asks you whether to mend it now, so you decide what you'd live with.
- Each deliverable is refactored by the best practice of its kind before you try it, and rn reviews its pull request as its author would before it proposes the merge, so reviewers meet a clean change.
- Where the way to make what you asked for changes, rn makes each thing again from its start, so nothing made the old way holds up your work.
- rn checks each way to make what you asked for, its license, upkeep, open issues, and standing, before it offers it, so you pick only among ways that hold.
- rn asks you before it makes something without the best practice of its kind, so what you try holds the quality its kind needs.
- rn works in a worktree you agree to, the one you started it in or one it makes as your repository's rules or your tools ask, so your own work stays as you left it.

## [0.11.0] - 2026-11-25

### Changed

- rn keeps only what your goal's people can't reach the goal without, and asks you only what your words and repository leave open.
- You sign off only the steps you choose to check, and you merge the pull request yourself.
- rn no longer needs Lane.

### Added

- An AI can start, pause, and pick up a run, so it can run rn in each worktree.

## [0.10.0] - 2026-11-22

### Changed

- You sign off a plan of the deliverables before rn makes any, and rn remakes each until its evaluators find it good for its people.
- rn works in its own worktree, so you keep working meanwhile.

## [0.9.0] - 2026-10-06

### Changed

- rn finds what you want behind your first words, and a user-like agent tries each result before you see it.

## [0.8.0] - 2026-07-07

### Added

- A session started under an older rn is brought up to date when you resume it.

## [0.7.0] - 2026-07-05

### Changed

- You sign off the plan, the approach, and the result, in place of each task.

## [0.6.0] - 2026-06-24

### Changed

- **Breaking:** the commands are `/rn:on`, `/rn:dn`, and `/rn:up`.

## [0.5.0] - 2026-06-24

### Changed

- **Breaking:** the commands are `/rn:rdy`, `/rn:brb`, and `/rn:bak`.

## [0.4.0] - 2026-06-15

### Changed

- An implementation expert writes each task, while the main assistant plans and reviews.

## [0.3.0] - 2026-06-15

### Changed

- rn no longer asks you about routine review fixes.

## [0.2.0] - 2026-06-14

### Added

- A draft pull request shows the plan before any work starts.

## [0.1.0] - 2026-06-13

### Added

- Goal-driven sessions that carry across conversations.
