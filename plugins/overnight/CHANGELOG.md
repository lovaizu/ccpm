# Changelog

## [0.1.0] - 2026-11-29

### Added

- overnight runs the works you give it in Claude Code while you're away, resuming each after a usage limit or an error, until it's done, or recorded as failed with its log.
- overnight's queue takes more works than one night's usage limit lets run, and runs each once in the order you gave them.
- `overnight --at <HH:MM>` holds a work until that local time, while the works after it run.
- overnight runs up to three works at once, or as many as `overnight --jobs <count>` sets, and never two in the same folder.
