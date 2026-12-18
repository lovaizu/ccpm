# Changelog

## [Unreleased]

### Changed

- pair judges each point by the few values you give it, kept in `knowledge.json` of your private repository, and asks you for them at its next start; it no longer keeps a lesson for each case, nor brings in Claude Code's notes, and leaves the `knowledge/` folder of an earlier pair for you to delete.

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
