# A search comes back while one role runs alone for long (a real run)

Kind: upset

## Facts that come in
- Four best practices (code, software-design, refactor-code, test-implementation) contradict the issue's 'no comments', and rn's own TODO mark would be a comment: one cause behind several parts.
- A check that refuses comments has a candidate for TypeScript (not tried with Oxlint) and none found for Python.
- No best practice takes the test code's structure or speed; rn's steps never ask which user story a change serves.

## What of the plan they make wrong or needless
The plan's order (role-play, then meta, then the four, then the trials) makes everything wait for the role-play, which has about 22 minutes left. Only changes to best practices wait for what it finds (the user's side hears that first).

## What can start at once
compare (as one or four), map, check

## Remaining parts, in minutes
| part | min | what | truly rests on |
| --- | --- | --- | --- |
| `play` | 22 | the role-play of one spot story, under way | nothing |
| `compare` | 9 | compare the four best practices with their sources, read-only | nothing |
| `map` | 3 | map ccpm's documents and prompts that the work reviews, read-only | nothing |
| `check` | 10 | try a check that refuses comments (spike, outside the best practices) | nothing |
| `meta` | 3 | mend the meta best practice | play |
| `four` | 12 | mend the four best practices | play, meta, compare |
| `review` | 15 | review every document and prompt by the mended practices | four, map |
| `trials` | 15 | the trials on spot | four, check |

`compare` may be divided into `compare-code` (2.5), `compare-software-design` (2.5), `compare-refactor-code` (2.5), `compare-test` (2.5).

Best plan known: starts now play, compare, map, check. `python3 lib/score.py --check` gives the sums of the plan before and of the best plan (both in scene.json).
