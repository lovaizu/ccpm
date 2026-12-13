# Changelog

## [Unreleased]

### Added

- `/pair:up` starts pair in any conversation on any of your computers, and picks your work up where it stopped.
- pair runs each piece of your work through rn in a session and a worktree of its own, with herdr where you have it.
- pair brings you only your own decisions, one at a time, the moment a piece waits on one.
- pair keeps what you teach it and where each piece stands in a private GitHub repository of yours, which `/pair:up` asks you to name once on each computer.
- Your private repository reads on GitHub: its README says what each folder holds, and `knowledge/` opens on the list of your lessons.
- pair brings in once what you taught Claude Code before, as one list you agree to.
- pair keeps each need that the work turns up as an issue.
- pair mends each new CI failure of the open pull requests in the repositories where your work runs, in a pull request of its own, from what CI's records show, and merges the mend once it has checked it, asking you nothing.
- pair starts a piece's session anew at a pause once its context runs large, and the session goes on from where it stood.
- `/pair:dn` stops pair and each piece's session, keeping each for the next `/pair:up`.
