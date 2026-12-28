# Design: dog's code with no comments

## Purposes of what this touches

- New: whoever mends dog reads each intent from names and tests.
- Old: dog behaves the same; its records on disk and GitHub keep their keys and folder names;
  its tests show each behavior; ARCHITECTURE.md holds the choices for the whole with their reasons.

## Form

The task and the repository's `best-practices/code` (N9) refuse comments and docstrings. Where the
installed 0.20.0 practice asks for a module opening or a why-comment (its N1 and N4), the task
holds over it: the module's one decision is its name and its line in ARCHITECTURE.md.

What only a comment told goes to the first of these that can hold it:

1. Nothing, where a name, a type, or an existing test case already says it.
2. A name or a type: a unit (`epoch_seconds`), a value's meaning (a constant), a set of values
   (`Literal`).
3. A test case, where breaking the behavior fails no test today.
4. ARCHITECTURE.md, for a reason that no name or test can tell: in the section that already owns
   it (strategy, components, state table), and one new list for why each wait is as long as it is.

## Change, take out, leave

- Take out: each comment and docstring that the ast-grep rule refuses.
- Change: names and types inside `plugins/dog/domain/scripts/` and `dev/dog/tests/`; new cases.
- Leave: directives, each test's Given, When, and Then, every printed message, every persisted key
  and folder name (`checkout`, `way`, `ids`, `sessions`, `mends`, `kept`), the CLI, and the
  TODO in ARCHITECTURE.md for the later task that runs the scan.
