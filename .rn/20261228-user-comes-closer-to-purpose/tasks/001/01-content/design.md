# Design

Purposes kept: each role gets only what it acts on; a result moves the task once; remaking that
brings no remedy ends; an older rn's record is read without loss; a user's own best practice in the
old form works. New: a refactoring is judged, code is made by `code` alone, a judge learns what the
users are at a loss with and how a use is tried, and only a judged closeness goes to the merge.

- `roles.after`: the refactorer's result goes to the evaluator, as the generator's does. A good
  evaluation sends a task that names `refactor` to the refactorer only where the Round judged was
  content (an older record), else closes it. The Round's sort, not the phase, tells which, so an
  older record ends and doesn't loop.
- `rounds`: results of one entry order generator, refactorer, evaluator, fixer, so the evaluator's
  is the later one in a refactoring's Round. `evaluated` counts refactoring Rounds too, and
  `record` holds `refactorer` to the same LIMIT as `generator`, so the new loop ends.
- `start`: a refactoring's Round is judged by the task's refactor best practice; any other by the
  kinds that made it.
- `kinds`: construction of code takes `code` alone. `older` reads the kind `test-implementation`
  as `code`, where all readings of older records already lie.
- `practice.judged`: copies `at_a_loss` and `trial`, where present, into the kind's entry of
  `goals`, beside its `what`; absent, the entry is as before.
- Acceptance test: the record and the order of roles already carry both ways (`plan`, `design`,
  then the inspection's roles due again; else the merge). What changes is what rn tells: the words
  at the merge (`MERGE_ASKED`) say which result goes where and the user's try of a UI, and the
  acceptance test's `for` in `words.json` says what it now judges.
- Schemas: descriptions of `next`, `evaluated`, and the refactorer's result follow. No shape change.
- Left: phases, due, the hook, the closed record.
