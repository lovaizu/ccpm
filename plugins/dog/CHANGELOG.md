# Changelog

## [Unreleased]

### Changed

- pair is now dog: on each of your computers, stop pair by `/pair:dn`, install `dog@ccpm`, uninstall `pair@ccpm`, and start dog by `/dog:up`.

<!-- TODO(rn@ccpm): dog's entry for what it does now, as dev/dog/architecture.md gives it. -->

### Added

- Tell pair once how it handles every piece of your work, such as how you review what a piece made, and pair handles each piece that way in every later conversation.

## [0.3.1] - 2026-12-20

### Fixed

- `/pair:up` shows your values as it syncs your private repository, so pair reads them before it judges any point instead of skipping them.

## [0.3.0] - 2026-12-18

### Changed

- A new conversation of pair on any of your computers goes on with each piece as the last one left it, and `/pair:up` starts a stopped piece again only once you say so.
- Update pair on each of your computers, as an earlier pair can't list or take a piece that this one has worked on.

## [0.2.0] - 2026-12-18

### Changed

- pair judges each point by the few values you give it, kept in `knowledge.json` of your private repository, and asks you for them at its next start; it no longer keeps a lesson for each case, nor brings in Claude Code's notes, and leaves the `knowledge/` folder of an earlier pair for you to delete.
- While a point of pair's waits on your answer, nothing of rn's or CI's work comes into your conversation with pair; the next point comes once you've answered.
- pair's CI agent and evaluator run as background sessions, which you see in Claude Code's agent view, and their work no longer writes to your conversation with pair.

## [0.1.1] - 2026-12-14

### Changed

- pair writes to your conversation only when a piece waits on you, stops, moves to another computer, or has a CI failure that pair can't mend, and asks you each question once until you answer it or it changes.

## [0.1.0] - 2026-12-13

### Added

- `/pair:up` starts pair in any conversation on any of your computers, and picks your work up where it stopped.
- pair runs several pieces of your work through rn at once, and gives each piece its own session and worktree.
- pair brings you only your own decisions, one at a time, the moment a piece waits on one.
- pair keeps what you teach it and where each piece stands in a private GitHub repository of yours, which `/pair:up` asks you to name once on each computer.
- pair mends each new CI failure of the open pull requests in the repositories where your work runs, and merges the mend once it has checked it, asking you nothing.
- `/pair:dn` stops pair and each piece's session, keeping each for the next `/pair:up`.
