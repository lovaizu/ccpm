# Changelog

## [0.1.0] - Unreleased

### Added

- `/spot:up` gives, in the language that you talk to Claude in, the address of a page where you pick any file of your repository, select its lines, and send a comment on them to your Claude Code session. The comment enters the session as a prompt that names the file and the lines, so you point at the exact place your feedback is about and talk the fix through in the same session.
- The comment form sends by the key with which your Claude Code sends a prompt, Enter or the one that your `~/.claude/keybindings.json` sets, and starts a new line by the keys that Claude Code starts one with, so your hands do on the page what they do in the session. The Enter that confirms an input method's conversion sends nothing, so you can write Japanese.
- spot's page shows the file that you have open again each time it changes, so you see each fix once Claude Code makes it, with no need to reload the page or to wait for a pull request review.
- Each comment, on lines or on the whole file, stays on the page as a thread over its place, where Claude Code's answer shows and you reply and ask for the fix, each reply entering your session's conversation too, so you talk the fix through at the place it's about. Each comment and reply gets its own answer, even when you send several while Claude Code is busy, and a turn that you interrupt shows as interrupted. A speech bubble beside a line counts its threads and opens them. Resolve takes the thread off the page, and the page keeps the threads while spot's server runs, a reload included.
- Only you, on your machine, reach spot's page, at the address that `/spot:up` gives with its token. Where Claude Code runs inside a Docker Sandbox, `/spot:up`'s answer gives the `sbx port publish` command to run on the host, or the page's address alone once you've published the port, so you open the page from your host's browser with no setting to change and run the command only when it's needed. Where Claude judges wrong whether the session runs inside a Docker Sandbox, or Claude Code runs in another kind of container, the Address and Port settings let you choose where spot's server listens.
