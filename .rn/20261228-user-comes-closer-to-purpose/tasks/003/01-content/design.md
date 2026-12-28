# Design

## Form (`dev/rn/best-practice.schema.json`, `meta`)

- Purposes: rn's roles and a user's own practices read the form as before; the kind now also says who is at a loss with what and how it's tried; each practice works alone.
- Form: `at_a_loss` (a string) and `trial` (`play`, `pinpoint`) lie at the top beside `goal`, optional until every practice has them. `meta` carries both itself, asks for each, asks each condition's source or why it departs, and names no record or role of rn's.
- Moved: `meta`'s two items on trying a practice on a deliverable go to its `trial`.

## `code`

- Purposes: the caller gets what they expect and can fix a wrong input; the maintainer knows nothing broke; the next change is small; takes the tests of the code that `test-implementation` covered.
- Form: three factors in the order of use: it does what's expected (test list, least code, refusal), tests show it (interface, whole result, repeatable), the code reads by itself (names, tidy-up, no comments).
- Taken out: the module's one decision and its opening sentence (module structure is another kind's, and a docstring is a comment); comments on purpose and doc comments.
- `test-implementation` goes whole: harness, judges, and stages are for trying the real thing, not the code.
- Left: kinds.py, tests, and pointers in other tasks' files.
