# Design: best-practices/test-design

## The use as things stand

A developer with spot's user stories and code, and nothing else, who asks what to try for "give the
next feedback without waiting" (US2) by the old form stops at its first item: it reads component
roles, agreed levels, and a skeleton's interfaces, and writes no body. Its cases are every class,
bound, and transition of each interface, its E2E cases are skipped for a product that holds a
prompt, and nothing is tried on the real thing. The many checks don't start from what the user is
after.

## Purposes

- From what the users want to reach, what to try and how, and what only the real thing shows (new).
- Cases as tests' Given, When, and Then; kept from the old form.
- Each gap reaches whoever can settle it before anything is built on it; kept.
- Works alone, on a product not yet built or already built (new).

## Form

Goal: the developer finds, before the users do, the faults that would keep them from their aim.
Factors, in the order of use: what's tried comes from the aim; each case is tried where its fault
shows at least cost and can fail; what only the real thing shows is tried there; what nothing tries
is told. Template: Cases, Real-thing trials, Not tried. `at_a_loss` and `trial` as meta says.

## Changes

- Take out: cases per variation of each interface (the tests of a part are its maker's), the fixed
  levels E2E, integration, and unit, the trace script (a case names what it serves), the skeleton and
  architecture as inputs, and the exception for products that hold a model.
- Keep, rewritten: whole Then, real input forms, properties for inputs no one can list, outside-in
  from the story, the gap list.
- Add: failures from walking the user's use, the real-thing trials, `at_a_loss`, `trial`.
