# Test implementation

## Report

The report serves one decision: whether every behavior of spot's code still holds, so that a
change can go out. Every case passes, and the cases run every line and branch of spot's server,
mod, scripts, and the page's `.ts` modules.

Each branch that no input reaches carries an `istanbul ignore` hint, at that branch alone, that says
why: a rethrow of an error of another kind than the one caught, and a default after `??` that the
types ask for but no caller leaves out.

Run the tests and the report from the top of the repository:

```console
(cd dev/checks/typescript && bun install --frozen-lockfile)
export SPOT_COVERAGE="$(mktemp -d)"
bun run --cwd dev/spot test
bun dev/spot/tests/coverage/report.ts "$SPOT_COVERAGE"
```

`bun run test` prints each case that fails, with the file and the line where its check failed.
[coverage/report.ts](coverage/report.ts) prints the share of statements, branches, functions, and
lines that the cases ran across all of spot's code. Where a module falls short of 100% in any of
them, the report also lists that module with its shares and the lines that no case ran, and exits
with 1. [dev/checks/check.sh](../../checks/check.sh) runs both on each
push. Bun's own coverage counts no branch, so [coverage/instrument.ts](coverage/instrument.ts)
counts with Istanbul as Bun loads each module, in the tests' process and in each server and script
process that a test starts.

## Records

Each run keeps its records in the folder that `SPOT_COVERAGE` names:

- `<process>-<id>.json`: what one process of the run counted, by each module's path, in Istanbul's
  form.
- `coverage-final.json`: what every process counted, merged, with each module that no process
  loaded counted as unrun.

A run takes Bun at the version that `oven-sh/setup-bun` installs in
[tests.yml](../../../.github/workflows/tests.yml), and its packages from
`dev/checks/typescript/bun.lock`.

## Checks of a run

Each case is a test in [unit/](unit/), in the folder of the part it checks and the file of the
module, named by its Given, When, and Then.

## Checks and judges

No case asks a judge. Each double of something outside spot gives each result from a record of
what the real thing gave, and each record file names the real thing it comes from and the steps
that made it:

- [unit/hooks/engine.ts](unit/hooks/engine.ts), Claude Code's engine that the mod runs in, from
  [claude-code-2.1.334.json](unit/hooks/recorded/claude-code-2.1.334.json), for a question to
  choose, from [claude-code-2.1.337.json](unit/hooks/recorded/claude-code-2.1.337.json), for a
  permission request, from [claude-code-2.1.341.json](unit/hooks/recorded/claude-code-2.1.341.json),
  and for a turn aborted and a subagent stopped, from
  [claude-code-2.1.341-stop.json](unit/hooks/recorded/claude-code-2.1.341-stop.json).
- [unit/page/browser.ts](unit/page/browser.ts), the browser's requests to spot's server, from
  [spot-server-0.1.0.json](unit/page/recorded/spot-server-0.1.0.json), from
  [spot-server-0.2.0-html-view.json](unit/page/recorded/spot-server-0.2.0-html-view.json) for the
  HTML view, from
  [spot-server-0.2.0-permissions.json](unit/page/recorded/spot-server-0.2.0-permissions.json) for
  the card for its permission requests, from
  [spot-server-0.2.0-stop.json](unit/page/recorded/spot-server-0.2.0-stop.json) for the stop of a
  thread's work, from
  [spot-server-0.3.0-workers.json](unit/page/recorded/spot-server-0.3.0-workers.json) for the
  threads with the workers' states and messages, and from
  [chromium-159.json](unit/page/recorded/chromium-159.json).
- [unit/scripts/gh.ts](unit/scripts/gh.ts), the `gh` that `scripts/pr.ts` runs to learn the pull
  request's base branch, from [gh-2.105.0.json](unit/scripts/recorded/gh-2.105.0.json). Where the
  case's Given names a gh that never answers, or none on the `PATH`, the double stands in for that
  machine, as no record holds a hang or a missing program.

A case whose Given names what the real thing never gives, such as `gh` output that names no pull
request, or an event that spot's server checks before it sends, changes only that field of a
record, by the double's `answerWith` or `replyChanged`.

Two doubles stand in for parts of spot that no test can load unchanged:

- In [register-agent.test.ts](unit/hooks/register-agent.test.ts), the command table routes a
  comment to a plugin's agent, as no command of spot's table takes the mod's agent route yet.
- In [router.test.ts](unit/page/router.test.ts), `virtual:file-routes` holds the routes that
  filesystem-routing's own scanner reads from `src/routes/`, and each page's module stands in by a
  page that names its file, as only Vite's plugin serves a route's module, by the query of its
  address.

Where happy-dom, the browser that the page's tests run in, departs from the HTML standard on a
point that a case rests on, the case puts the standard's way back for that point alone, naming its
section. In [FileView-html.test.ts](unit/page/features/file/FileView-html.test.ts), a message that
the picker in an HTML file's frame posts to the page carries the frame's window as its source, as
[posting messages](https://html.spec.whatwg.org/multipage/web-messaging.html#posting-messages)
says, where happy-dom gives the page's own window. happy-dom records no entry of
[Resource Timing](https://www.w3.org/TR/resource-timing/) for a file that a frame loads, so in
[picker.test.ts](unit/server/picker.test.ts) the browser's `PerformanceObserver` hands the picker
the entries that a case names, and in FileView-html.test.ts a case posts to the page, as the frame,
the picker's message that names the files the frame loaded. happy-dom lays nothing out, so in
picker.test.ts a part that a case makes scrolls no further than its content reaches, as
[`scrollTop`](https://drafts.csswg.org/cssom-view/#dom-element-scrolltop) says. happy-dom never calls an
`IntersectionObserver` back as its element comes into the window or leaves it, so in
[ThreadChat.test.ts](unit/page/features/feedback/ThreadChat.test.ts) a case calls the card's
observer back with whether its messages show, as the
[update intersection observations steps](https://www.w3.org/TR/intersection-observer/#update-intersection-observations-algo)
do.

The tests run the server, the scripts, git, and the page's packages themselves, with no double. A
case mounts a part of the page as compiled by Solid's own JSX compiler, the one that the page's
build runs, by [unit/page/jsx.ts](unit/page/jsx.ts).

## Stages

1. One module, `server/probe.ts`: its case passed, and the report counted it.
2. Each part in turn, the server, the scripts, the mod, and the page: each case passed.
3. Every case three times, each in a shuffled order, by `bun run test --randomize` with the seeds
   11, 22, and 33: each case passed every time.
