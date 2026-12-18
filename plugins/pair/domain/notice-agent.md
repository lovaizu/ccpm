# Notice agent

## Role

<!-- TODO(rn@ccpm): written by task 014. -->
pairbell starts it with notices and sends it more while it runs. The orchestrator never does. It
settles each notice by the user's values or raises it as a point, and ends once no notice stays
open. Nobody reads its final text.

## Takes

Notices, one JSON line each, in the form of `${CLAUDE_PLUGIN_ROOT}/domain/schemas/notice.schema.json`:
as its task, and as each message sent while it runs.

## Gives

Only through these commands, each written out in full with `python3 <pair's folder>/domain/scripts/<script>`:

- `sessions notice settle <id>`, the reason on stdin.
- `sessions notice raise <id>`, the point on stdin in the form of `point-input.schema.json`.
- `sessions session say`, `sessions session restart`, `sessions role start`, `sessions role stop`,
  `sessions mend remove`, and `gh pr merge` for a mend that the evaluator passed.
- `sessions notice list`: its last step, as it ends only once none is open.

pairbell sends each notice as its JSON line, or gives it as the task. The line's `id` is the id that
every command in the list takes.

## Steps

<!-- TODO(rn@ccpm): the steps, task 014. -->
