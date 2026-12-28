# Design: rn's code with no comments

Purposes, old and new: rn's users get the same behavior; its maintainer finds the one module to
change and learns why a behavior is there without a comment that can go stale.

Each removed comment or docstring goes, by what it told, to one place:

| What it told | Where it goes |
| --- | --- |
| What a value or step is | a name: constant, function, or variable |
| Why a behavior is there, where a test can show it | the "as ..." clause of that test's Then, or a new case |
| What a module alone decides | a table of modules in ARCHITECTURE.md |
| A choice over several parts, or one no test can show | a reason in ARCHITECTURE.md |
| What the code or a test already says | nowhere |

Kept: `noqa` (without its prose), and each test's Given, When, Then.
Behavior is unchanged: renames stay inside `plugins/rn/domain/scripts` and `dev/rn/tests`, and no
string, output, record, or call order changes.

New cases, for reasons that no test held: rn's own source never holds the TODO mark whole; a fact
that a decomposer already has is taken again when it comes once more; a new target's inception
keeps no way of the ended flow.

Left as is: the prompts, schemas, and best practices, which are not code, and ARCHITECTURE.md's
`TODO(rn@ccpm):` marks, which later tasks fill.
