# Changelog

## [Unreleased]

### Changed

- Nothing of pair's own work enters your conversation with pair any more: a background session of Claude Code's settles each notice of rn's and CI's that your values settle, and you see no line of it.
- A point that needs you shows whole in your conversation, with its options and pair's recommendation and what the piece said, and stays the last thing in it, as neither the next point nor any work of pair's enters the conversation until you've answered.
- Every line that pair shows, in your conversation, reads in Japanese where Claude Code's `language` setting names Japanese, and in English otherwise. pair's own troubles say what happened. A point's recommended option carries a ★.
- Nothing shows over your prompt. Where each piece stands, pair tells you in the conversation only when you ask, a piece that runs on no computer among them with where it stood and each CI failure that waits with it, and a point asks whether to start it again; pair starts it only on your word.
- A point about a piece that comes from its evaluator's or CI agent's result, or from the CI of its pull request, names that piece, so that pair tells you the piece waits for your answer while the point is open, never that pair is handling it.
- The calls that pair's tools make to hold or end a turn, and their results, no longer show in your conversation, so that a send that isn't the answer to a point shows only your words and pair's answer.
- pair mends each CI failure without asking you whether to.
- A session that pair starts can still give spot's replies to its thread's worker and message its own agents, and only a message to another session, which would reach your conversation, is refused.
- pair needs Claude Code 2.1.352 or later.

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
