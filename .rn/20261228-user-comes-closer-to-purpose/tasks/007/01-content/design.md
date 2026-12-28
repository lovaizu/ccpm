# Design: the check that refuses comments

## Purposes

- New: a reader of ccpm's code isn't misled by a comment that went out of date.
- Kept: one `setup.sh` readies a worktree, tools come from the lock in `.config/mise/`, and a push
  waits only for checks of seconds.

## Form

- `dev/checks/ast-grep/sgconfig.yml`: ast-grep's own project, with no script around it. Its top
  gives the two commands, run from the top of the repository, for the task that enters them into
  `check.sh`.
- `rules/`: one rule for each way of writing a comment: Python, TypeScript with JavaScript, shell,
  CSS. TypeScript and JavaScript parse as TSX, so their directives are written once.
- Refused: every comment node, and in Python every bare string statement, a docstring among them.
- Passes: a shebang on the first line, a directive of a tool that ccpm runs, a license notice, and
  the docstring of a `test_` function that holds Given, When, and Then in that order.
- Left out, by each rule's `ignores`: what a build writes and what lovaizu/repofiles puts.
  Configuration is in no rule's language.
- `tests/`: one test file for each rule. Each snippet says its case, as ast-grep names a failed
  case by its snippet. No snapshots: a case's result is refused or passed.
- `.config/mise/`: ast-grep pinned and locked for every platform. `setup.sh` already installs all
  of that folder, so it gets no new step.
- `setup.sh`: its comments go. What only one told goes to a name; the rest the code already says.

## Best practice of test implementation

The rule tests are the deliverable's only tests, and they run no product whole. There's no run,
record, judge, or stage, so only its condition on comments applies.
