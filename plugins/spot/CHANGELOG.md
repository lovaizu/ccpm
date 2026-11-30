# Changelog

## [0.1.0] - Unreleased

### Added

- `/spot` gives the address of a page where you pick any file of your repository, select its lines, and send a comment on them to your Claude Code session as a prompt that names the file and the lines, so you point at the exact place your feedback is about and talk the fix through in the same session.
- spot's page shows the file that you have open again each time it changes, so you see each fix once Claude Code makes it, with no need to reload the page or to wait for a pull request review.
- spot's page answers only you, on your machine, at the address that `/spot` gives with its token, and a setting of the address and the port lets you open it from your host's browser where Claude Code runs in a sandbox.
