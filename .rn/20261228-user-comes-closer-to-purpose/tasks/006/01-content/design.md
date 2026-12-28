# Design: dog's documents in the plugin's folder

Purposes
- New: a dog developer finds why (`plugins/dog/PRODUCT.md`) and the whole's choices
  (`plugins/dog/ARCHITECTURE.md`) each in one place.
- Kept: the objective, key results, concept, stories, choices, figures, and checks as they stand;
  dog's behavior; dog's user finds nothing new to do, only two links in the README.

Form
- `PRODUCT.md`: the product vision, with the 12 stories under O1 as `US<n>.`, as rn's does, words
  unchanged.
- `ARCHITECTURE.md`: the strategy, its User stories section replaced by one pointer to `PRODUCT.md`.
- Figures: `plugins/dog/images/`, beside `overview.svg`; no name clashes.
- Links that leave the plugin's folder (the plugin guide, rn's architecture strategy): full GitHub
  URL on main, as an install copies the folder alone. Links inside it: relative.
- Directory structure shows both documents in the plugin's folder.
- Test strategy, Lint: the lint refuses comments in code, marked `TODO(rn@ccpm):` until the
  ast-grep scan runs in `check.sh`.
- `README.md`, Documentation: a link to each document.

Impact
- Not mine: `.vale.ini` (first person in `PRODUCT.md`), `dev/README.md`, `.claude/rules/`.
- No `dev/dog/README.md` exists; `dev/dog/tests/` stays.
