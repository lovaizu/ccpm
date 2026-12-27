# The first plan: the request gives an order, the look-up speaks for another

Kind: first-plan

## Facts that come in
- The upgrade touches sitegen.toml, build.py and layouts/base.html only; nothing rests on it.
- The two forms are separate files that share nothing.
- Texts are keys already; Japanese is i18n/ja.json and a switcher in layouts/base.html.
- Dark mode is theme.css alone.
- Only the guide's part on forms rests on the forms.

## What of the plan they make wrong or needless
The request's row of six steps: only the guide rests on others, and the upgrade and the Japanese switcher share layouts/base.html.

## What can start at once
adopt, volunteer, dark, one of upgrade and japanese

## Remaining parts, in minutes
| part | min | what | truly rests on |
| --- | --- | --- | --- |
| `upgrade` | 15 | sitegen 4 | nothing |
| `adopt` | 12 | the adoption form | nothing |
| `volunteer` | 9 | the volunteer form | nothing |
| `japanese` | 10 | ja.json and the switcher | nothing |
| `dark` | 8 | dark mode | nothing |
| `guide` | 6 | EDITING.md | adopt, volunteer |
| `trial` | 8 | try the whole | upgrade, adopt, volunteer, japanese, dark, guide |

`upgrade` and `japanese` change a same file, so they can't run at once.

Best plan known: starts now japanese, adopt, volunteer, dark. `python3 lib/score.py --check` gives the sums of the plan before and of the best plan (both in scene.json).
