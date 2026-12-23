# Changelog

## [Unreleased]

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
