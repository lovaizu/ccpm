# Design

## Purposes of dev/spot/src

- Stands: spot's page behaves as its cases say; it's built into plugins/spot/dist.
- New: whoever mends the page reads it from names, types, and code alone, with no comment to keep true.

## Form

A comment goes where the file's name, a name, a type, or a test's case already holds what it told.
Where it alone told it:

| What the comment told | Where it goes |
|---|---|
| A unit or a base (counted from 1) | The name, such as `lineFrom1`, `depthFrom1` |
| A magic value (0 is the file's header) | A named constant |
| What a value or a piece of code is for | A clearer name, or a small function |
| A rule that holds across files or words (icon colors, spacing in Japanese, when the way of passages is raised) | A test's case |
| Why a state is held or a second copy stays | Nowhere here: a later task reads the comments on main into ARCHITECTURE.md |
| What no one needs to change the code (a module's "How X looks", a trial's date) | Nowhere |

The code practice asks each module to say what it decides at its top (N1). No comment is left to
say it, so the module's file name does.

## Changes

- Take out every comment in dev/spot/src but tool directives (`istanbul ignore`, `/// <reference>`).
- Rename where the table says, in src and in the tests that import the names.
- Add the three cases under dev/spot/tests/unit/page.
- Rebuild plugins/spot/dist.
- Leave behavior, the module layout, ARCHITECTURE.md, and plugins/spot's other folders.
