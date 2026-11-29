# Changelog

## [0.1.0] - 2026-11-29

### Added

- overnight runs the pieces of work that you give it in Claude Code while you're away, up to three at once, and resumes each by itself after the usage limit or an error stops it, so you find each done by morning, or recorded as failed with its log.
- overnight's queue takes as many works as you give it, more than one night's usage limit lets run, and runs each once in the order you gave them, so you can hand it a night's worth of work at once, and the works that the night doesn't reach run once the queue goes on.
- `overnight --at <HH:MM>` has a work wait in the queue until that time in the computer's local time, the next time the clock reads it, while the works after it that can start now run, so you can give the night's works before you go to bed and have one start once the usage limit has lifted.
- overnight runs up to three works at once, or as many as `overnight --jobs <count>` gives, which the queue keeps for the works after it, and never two in the same folder, so you find more of the night's works done by morning while no two works edit the same files.
