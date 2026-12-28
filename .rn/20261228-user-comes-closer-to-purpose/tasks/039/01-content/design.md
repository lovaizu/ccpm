# Design: the evaluator's two starts, and a story's role-play (task 039)

Purposes kept: each role's end moves its task on by its record; older records are read as before;
two evaluated Rounds at most; a result that arrives too late is told, not taken.
New: play and test are two starts; no second start with no hypothesis; a task that makes nothing
starts at the evaluator.

Form
- `play` is one more record of a Round, beside `evaluator`, written by the same role. It takes its
  place in `rounds.RESULTS`, before `evaluator`, so order, validation, and alignment serve it as they
  serve each record. `roles.role_of` says which role writes a record.
- `roles.after`: play with hypotheses -> evaluator again, same Round. Play with none -> as an
  evaluation that found nothing. A Round counts as evaluated once, by either record.
- Which start: whether the Round holds play.json. The hook takes the record that the reply names, and
  refuses evaluator.json in a Round with no play.json.
- `steering start` refuses a second start on a play with no hypothesis (a play the hook never took).
- Construction takes `next: evaluator`; a start with no Round under way makes a content Round. Given
  is the same as for any evaluator. The "no Round to evaluate" refusal goes.
- A new schema, play.schema.json. evaluator-round.schema.json keeps its form, so older records hold.

Left as is: steering's form, `next` names, older.py, words, view, due.
