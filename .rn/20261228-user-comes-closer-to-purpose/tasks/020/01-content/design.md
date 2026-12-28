# Design: best-practices/software-design

Purposes: what changes together stands in one place, so the code is easy to change (new center);
the parts fit to bring about what users get, direction is checked by a tool, a design can be drawn
before bodies exist or mended in code that stands (old, kept); the best practice works alone and
takes the form with `at_a_loss`, `trial`, and a source in each `why`.

Form: goal is the developer's change in one place. Four factors in the order a developer meets them:
finds the place (modules, state), the change stays there (interfaces, direction, extension), the
parts fit (handoffs), tests tell soon and truly (test layout, doubles, speed). The deliverable is
the code's structure, so the template holds: Modules, Interfaces, Dependencies, State, Extension
points, Tests.

Change: rewrite both files.
- Take out: module docstrings and doc comments (the names say the decision), the Gaps section (a
  contradiction in what was chosen is told to whoever asked), the Prompt section (a prompt is one
  more module with an interface), and each naming of another kind.
- Keep: one decision to a module, state holders, the tool rule with its throwaway break, the empty
  body that names itself, the type check across handoffs.
- Leave: kinds.py and the other best practices, which are not this part.
