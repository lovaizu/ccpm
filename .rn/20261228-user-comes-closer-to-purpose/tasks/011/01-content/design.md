# Design: task 011

## Purposes

- NEW: a developer reads in one place why spot holds each state (the table of states in
  plugins/spot/ARCHITECTURE.md), now that no module's comment says it.
- Kept: each fact stands in one place; spot's user gets the behavior they had.

## Form

The table stays the one home. Each state that isn't only a part's drawing has a row; a reason that
belongs to a state already listed joins its row, not a second one. Rows go in the order server, mod,
page. A state with no reason in the removed comments, the table, or a test goes (none found yet).

## Change and leave

- Change: the table and its TODO, in ARCHITECTURE.md.
- Mend: only what the whole trial of spot shows the comment removal broke.
- Leave: the Test strategy's TODO on the ast-grep scan (task 027), every other part.
