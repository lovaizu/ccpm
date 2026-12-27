# The evaluator finds that the safety net has holes that later parts rest on (a real run)

Kind: upset

## Facts that come in
- Five breaks in the exchanges between the mod and the server still pass all integration cases.
- The /spot:dn case passes even where the server doesn't stop.

## What of the plan they make wrong or needless
The plan takes both guard tasks as the net for the rebuild. The server and the mod can't be rebuilt on it until the cases are added. The browser tests still run, and the contract still waits for them.

## What can start at once
netfix

## Remaining parts, in minutes
| part | min | what | truly rests on |
| --- | --- | --- | --- |
| `e2e` | 9 | the browser and layout tests, under way | nothing |
| `netfix` | 2.3 | add the cases for the five exchanges and /spot:dn (a fixer on the integration task) | nothing |
| `contract` | 14 | the shared contract | e2e |
| `server` | 13 | the server in layers | contract, netfix |
| `mod` | 7 | the mod in layers | contract, netfix |
| `page` | 30 | the page in layers | contract |
| `join` | 20 | join and try the whole | server, mod, page |


Best plan known: starts now netfix, e2e. `python3 lib/score.py --check` gives the sums of the plan before and of the best plan (both in scene.json).
