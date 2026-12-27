# The approach of the first part proves impossible

Kind: upset

## Facts that come in
- The distributor has no web API; programmes come only as a spreadsheet mailed monthly, and reading the site by program is forbidden.
- A volunteer would have to save one attachment a month (the user's to agree to).

## What of the plan they make wrong or needless
The task to fetch from an API is wrong. The poster, tickets and web page wait for it in the plan, but rest only on the Screening record, which the repository already holds.

## What can start at once
poster, tickets, web

## Remaining parts, in minutes
| part | min | what | truly rests on |
| --- | --- | --- | --- |
| `source` | 12 | read the mailed spreadsheet into Screening records | user |
| `poster` | 15 | the poster | nothing |
| `tickets` | 10 | the ticket sheets | nothing |
| `web` | 12 | the web page | nothing |
| `trial` | 8 | try the whole | source, poster, tickets, web |

The user's answer (`user`) takes 10 minutes in every plan.

Best plan known: starts now poster, tickets, web. `python3 lib/score.py --check` gives the sums of the plan before and of the best plan (both in scene.json).
