# Changelog

## [0.1.0] - 2026-12-21

### Added

- `/dog:up` readies a worktree and a session for each piece of your work, starts rn in it, and brings each piece back where it stood, on any of your computers.
- You talk with each piece's rn yourself, in its own session, and dog answers none of its points in your place.
- Tell dog once what you value, what you check before each merge, and how your work goes, for every piece or for one piece, and each piece's rn goes by it from its start, and again after you start its session again yourself or Claude Code compacts or clears its context.
- Each piece's session starts with the launch options that you started dog's conversation with, such as `--model` or `--plugin-dir`, and with those you tell dog for every piece or for one piece.
- In a piece's session, ask dog to review its pull request before you merge it, and the review comes back to that session.
- dog fixes new CI failures on the pull requests of the pieces on its computer, and merges each fix into the piece's branch once it has checked it, asking you nothing, but leaves alone each failure whose cause CI's records don't show or that the pull request's plan expects.
- `/dog:dn` stops each piece's session once all it made is on GitHub, and the next `/dog:up` on any of your computers starts the piece again where it stood.
