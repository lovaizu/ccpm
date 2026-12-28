# Design

Purposes: spot's server, mod, and contract behave as they do (spot's users), and their developer
reads them by names, types, and tests' cases alone, with no comment to keep in step (this task).

Form:

- Code: every comment goes. Directives (`istanbul ignore`, with its reason) stay. The module
  openings that the code practice asks for go too, as the steering's design allows no comment.
- A unit, a base, or what a value is for that only a comment gave goes into the name of a value,
  constant, or function. Names that the page or the tests import, and wire or kept keys, stay, as
  other tasks write those files and kept data must still read.
- A behavior or its reason goes into the name of the test case that checks it
  (`dev/spot/tests/unit/`, names only, Given, When, and Then kept). A case is added only where no
  test held it: what a way's number is raised for, what the contract may import, the `<seen>` tag
  that the worker's prompt names, and the models' traits.
- Left out: what a name, a type, a test, or a check already says, and why a state is held or a
  second copy stays, which a later task puts into ARCHITECTURE.md from main.

Unchanged: behavior, exported names, messages, and every file of the page.
