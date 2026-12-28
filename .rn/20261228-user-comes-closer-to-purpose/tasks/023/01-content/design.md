# Design of refactor-code and refactor-doc

## Purposes

- Already: a refactoring keeps each behavior, or each fact and meaning, and leaves a whole that its
  people read and change with ease.
- New: the people get mended what no single part shows. The practice takes the new form, with
  `at_a_loss`, `trial`, and a source in each `why`, names no other kind, phase, or role, and asks
  for no comment in code.

## Form

One test for each condition: can a reader judge it from one part alone? If so, it goes. If it takes
two or more places, it stays. Each factor follows the change or read that fails without it.

| Factor | refactor-code | refactor-doc |
| --- | --- | --- |
| Nothing relied on changes | behavior by tests; choices for the whole | facts and meaning |
| Each thing found from the whole | none | headings and one topic a section; order of dependency |
| One place, one answer | rule once; one way; no two places disagree; one name | only what the whole lacks; fact once; one name; parts agree |
| Only what's needed | elements; checks and fallbacks | (in the row above) |

## Taken out

- Shows in one part alone. Code: names that say what they hold, function load and summary,
  comments on odd code. Documents: amount in one paragraph, figures, sentence, comma, word, AI
  marks.
- Comments: a copy that can't be shared gets a test that compares the copies, and a difference gets
  a name or a test, in place of a comment.

## Left

The behavior kept by the old items that stay: small steps, pinning tests, leaving each behavior
change to the owner, and checking the facts listed before against the documents after.
