# Changelog

## [Unreleased]

### Fixed

- A piece no longer waits on an order that dog itself made up.

## [0.3.0] - 2026-12-26

### Changed

- dog asks once which model each part of every piece runs on, so to run pieces on another, tell dog instead of starting it with `--model`.
- After an update, the next `/dog:up` brings your private repository to what the new dog uses, and asks before it removes or rewrites a record of yours. Update dog on each of your computers.

## [0.2.0] - 2026-12-23

### Added

- Tell dog to set a piece aside, and it rests through each `/dog:up` and `/dog:dn` until you take it up again.
- Tell dog to remove a piece, and dog clears all of it away.

### Changed

- Once a piece's pull request is closed, even without a merge, dog removes its session, worktree, and branch, and asks only where work would be lost.
- A piece's branch on GitHub goes too once the piece ends.

### Fixed

- `/dog:dn` ends each piece's session as soon as rn has stopped there, even where rn had nothing left to push.
- Outside herdr, the first `/dog:dn` stops a piece's session at rest, where it could fail and ask to be run again.

## [0.1.0] - 2026-12-23

### Added

- `/dog:up` readies a worktree and a session for each piece of your work and starts rn there.
- You talk with each piece's rn yourself, in the piece's own session.
- You tell dog once what you value, what you check before each merge, and how your work goes, and rn goes by it in every piece.
- Each piece's session starts with the launch options that you started dog's conversation with.
- Ask in a piece's session, and dog reviews its pull request before you merge it.
- dog fixes CI failures on your pieces' pull requests without asking you.
- `/dog:dn` stops each piece's session, and the next `/dog:up` on any of your computers picks the piece up where it stood.
