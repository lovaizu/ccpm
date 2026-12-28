# Design

Purposes: each AI acts without repetition or contradiction, and does all it did. Each prompt works
alone for its reader, so words that two readers each need stay in both.

Form: a fact lies where its one reader reads it, and agrees with what the scripts and schemas do.

Change:

- rn's four skills: the scripts' paths and uses move to `orchestrator.md`, which each skill has the
  orchestrator read whole. Each skill keeps rn's folder, which only its entry can fill in.
- `decomposer.md`: who gets what follows `start.py`. Maker: words, `for`, `rests_on`, steering,
  repository. Evaluator: words and repository, no `rests_on` or design.
- `about-rn.md`: the basic flow names five phases, as the schema and `phases.py` do. "A basic part"
  becomes the parts of the table, as "basic" then means one thing.
- `evaluator.md`: why transcripts stay is said once, in Output.
- `spot/domain/main-loop.md`: step 1 drops what the Role already says.
- `dog/domain/orchestrator.md`: drop the two part paths; each agent definition gives its own.

Leave:

- Code files and JSON schemas (the code refactorings' and, by the start, not Markdown), best
  practices and their templates (task 032), PRODUCT.md, ARCHITECTURE.md, and READMEs (other tasks).
- Words that several roles need, with no shared file that all of them read: the three makers' output
  and checking rules, the skills' and agent entries' openings.
- Each step's purpose and intent, also where `one-way.md` gives a like reason, as trials showed a
  step that only points elsewhere gets skipped.
- `generating-with-best-practices.md` and `evaluating-with-best-practices.md`: two readers.
