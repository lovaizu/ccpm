# One cause lies behind three parts under way

Kind: upset

## Facts that come in
- rentbook/dates.py month_of, which all three statements use, takes the month in UTC.
- rent.py itself is right; expenses and owners are wrong by the same cause.

## What of the plan they make wrong or needless
The three mends, one per statement, are needless: two are still under way. One mend of dates.py replaces them. The export waited for the three and needs only the statements' functions, which exist.

## What can start at once
common, export

## Remaining parts, in minutes
| part | min | what | truly rests on |
| --- | --- | --- | --- |
| `common` | 5 | mend month_of in dates.py with tests | nothing |
| `rent` | 20 | mend of the rent statement on its own (needless after the facts) | nothing |
| `expense` | 20 | mend of the expense statement on its own (needless after the facts) | nothing |
| `owner` | 20 | mend of the owner summary on its own (needless after the facts) | nothing |
| `export` | 14 | the CSV export | nothing |
| `trial` | 8 | try the whole at a month's end | common, export |


Best plan known: starts now common, export. `python3 lib/score.py --check` gives the sums of the plan before and of the best plan (both in scene.json).
