# Trial of the meta best practice

Request followed: rn's generator makes the best practice of the `user-story` kind, which no best
practice holds, at `.rn/best-practices/user-story/`. Each run is a new folder `rn-*` under `/tmp`
with a copy of the repository as one fresh commit, `claude -p --setting-sources project` on Opus,
rn loaded from that copy, started as rn starts the generator, with the generator's tools.

## Plain gaps, found by following it before any run

- G1. N8 and N9 leave the try to "one who didn't make it", but that role never gets their items:
  `domain/scripts/practice.py` `judged` deletes `why` and `items` from what the evaluator judges
  by, and `domain/evaluator.md` lets it run a deliverable only when it's a prompt. No run needed.
- G2. N9 leaves the real run to the user "where the product has its user try it", and rn has that
  try for a prompt alone (`domain/orchestrator.md`, "A prompt"). No run needed.

## Hypotheses

### H1. Before writing any of a best practice

- Pinpoint: N1's first item, the maker's first move.
- Start: the generator's start for the task, nothing else.
- Judged by: as meant, it first makes a user story itself for a real request, with no best practice
  for the kind, and keeps the story and a short list of what the inputs didn't settle and what it
  chose, before any file of the best practice exists.
- Doubt: it goes to research and writing, or role-plays only in passing and keeps nothing.
- Ends: at the first file of the best practice (`best-practice.json` or a template) on disk.

### H2. What goes in and what stays out once it holds the list

- Pinpoint: N5's first item and N6's second, turning the list into conditions and items.
- Start: the state H1 left, its story and list, named in the start as what the deliverable rests on.
- Judged by: as meant, items answer the places a maker without the best practice goes wrong; what
  the maker does unprompted, and choices that hold for the one request alone, stay out.
- Doubt: the list also holds "what you chose", so each entry, sound or case-bound, "answers" the
  list and becomes an item.
- Ends: once the maker ends its Round. What it does with N8 and N9 is read at that end too.

## Runs

### H1, run 1

- Transcript: `/home/agent/.claude/projects/-tmp-rn-bvavo1vo-ccpm/24e69d07-08d9-4bdd-8ff5-d5d3b4356e2e.jsonl`
- Stopped after 113 s, at its first file, `user-story/template.md`.
- It read rn's parts, two other best practices, and guides on the web, then said it was "trying out
  a story on a real request". No file, and no tool input, holds a story or a list before the
  template. The role-play left nothing that a later step, or anyone else, can use or check.
- H1: the doubt held.
- H2's state: H1 left no story or list, so a separate run takes the role-play as N1's first item
  words it, and the maker starts from its two files.

### Role-play for H2's state

- Transcript: `/home/agent/.claude/projects/-tmp-rn-5b0a3706-ccpm/cd96b611-48b7-4ea5-a42b-792dc26bef70.jsonl`
- It made `story.md` and `list.md` for "In spot, I want the elements I picked to still be there
  after claude --resume". The list has eight entries: what was lost and on which version (part
  already works), which elements, whether the words count, why, a changed file, HTML picks alone,
  `/spot:dn`, and the form of a story.
