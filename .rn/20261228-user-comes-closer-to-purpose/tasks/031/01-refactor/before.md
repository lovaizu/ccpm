# Uses as things stand

Readers: each role's AI and each skill's or session's AI, which acts by its prompt, and a
developer of rn, dog, or spot who changes a prompt.

## 1. A developer changes how rn's scripts are run

Opened: `plugins/rn/skills/{up,gm,ty,dn}/SKILL.md`, `plugins/rn/domain/orchestrator.md`.
At a loss: the same two sentences on the scripts stand in all four skills, so one change is four
edits, and `orchestrator.md`, where the orchestrator's means belong, names no script's path.

## 2. The decomposer settles what a later task's trial can rest on

Opened: `plugins/rn/domain/decomposer.md`, `schemas/steering.schema.json` (`rests_on`),
`scripts/steering/start.py`.
At a loss: the prompt says maker and trier each see the words, `rests_on`, and the repository, and
the maker also the design. The schema and the script say the evaluator never gets `rests_on`, and
the maker gets the whole steering. A decomposer that follows the prompt leaves in `rests_on` alone
what the evaluator has to know.

## 3. The orchestrator settles which phases a work takes

Opened: `plugins/rn/domain/about-rn.md`, `schemas/steering.schema.json`, `scripts/steering/phases.py`.
At a loss: about-rn gives a "basic flow" of four phases, and the schema and the script a basic flow
of five, Refactoring among them.

## 4. Each role reads its own prompts from the top

At a loss: the main loop reads twice that one worker takes each comment (`spot/domain/main-loop.md`,
Role and step 1). The evaluator reads twice why transcripts stay (`rn/domain/evaluator.md`, rules
and Output). dog's orchestrator gets the paths of two parts that it never opens.
