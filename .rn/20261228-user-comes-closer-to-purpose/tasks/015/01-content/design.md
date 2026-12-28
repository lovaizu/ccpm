# Design: no comments in the checks' code

## Purposes

- New: whoever mends a check reads its intent from names and tests alone.
- Kept: every check and test run does what it did, a push waits only for checks of seconds, and the
  files of lovaizu/repofiles and the configuration stay as they are.

## Form

- Code here is what a rule of the comment check reads: Python, shell, TypeScript, JavaScript, and
  CSS, outside `plugins/` and `dev/<plugin>/`, without the task's "Not own" files. JSON with
  comments, such as `tsconfig.json`, is configuration and stays, as do YAML, TOML, `.vale.ini`,
  `.gitignore`, and `.claude/hooks/check-texts.sh`. Shebangs and each test's Given, When, and Then
  stay.
- What only a comment told goes to the first of these that holds it:
  - nowhere, where the code, its messages, or a rule in `.claude/rules/` already says it, as for
    the docstrings of `figures.py`, `standalone.py`, and `practices.py`;
  - a name of a function, constant, or variable;
  - a test, where the fact is a behavior that a tidy-up could drop with nothing failing:
    `held`'s report says what a finding is for, `scratch.sh` cleans up on a signal too, and
    `tests.sh` runs spot's E2E report after a failed run, takes the records' folder from
    `SPOT_E2E_RECORDS`, and holds each plugin to the coverage bar alone.
- Names that other files call (`held`, `scratch`, script paths, arguments) stay.
- A why of an existing test goes into its Given.

## Best practice

The user's decision that code holds no comment outranks the module openings and doc comments that
the code best practice asks for. The tests run no product whole, so of the test-implementation
best practice only its condition on comments applies.
