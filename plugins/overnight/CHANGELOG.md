# Changelog

## [Unreleased]

### Added

- overnight runs the pieces of work that you give it in Claude Code one after another while you're away, and resumes each by itself after the usage limit or an error stops it, so you find each done by morning, or recorded as failed with its log.
- overnight's queue takes as many works as you give it, more than one night's usage limit lets run, and runs each once in the order you gave them, so you can hand it a night's worth of work at once, and the works that the night doesn't reach run once the queue goes on.
- `overnight --at <HH:MM>` has a work wait in the queue until that time in the computer's local time, the next time the clock reads it, while the works after it that can start now run, so you can give the night's works before you go to bed and have one start once the usage limit has lifted.
