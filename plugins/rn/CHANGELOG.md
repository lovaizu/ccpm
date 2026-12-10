# Changelog

## [Unreleased]

### Fixed

- Where rn runs its AI roles for different parts of your work side by side, each role now ends once its own result holds, so no role waits on another, and rn asks each role only for its own result.
- Where rn runs its AI roles for different parts of your work side by side, one role's end no longer removes the folder in which rn's AI evaluator of another part still tries that part, so each evaluator finishes its try.

## [0.15.0] - 2026-12-09

### Changed

- From the first version you see, the code and the tests that rn makes hold a comment only for what the code can't say, such as the reason for a choice, so you change the code without changing a comment that only said it again.

### Fixed

- Where rn weighs what its AI evaluator found in a part and finds the part ready, rn now records it as completed and starts no role only to close it, so rn's records show each finished part as completed. rn no longer makes that part again, mends it with nothing to mend, or records it as canceled, so a finished part costs no extra time or usage. Work that you started with an older rn goes on after you update rn.
- rn's AI evaluator now tries a best practice that your work makes as your repository keeps it in `.rn/best-practices/`, without copying it in by hand, so what it finds speaks of the best practice that you merge.

## [0.14.2] - 2026-12-02

### Fixed

- A small mend after rn hands the work over to you, such as a rename, takes one mend, not a remaking of the part, so a small change no longer waits while rn makes and checks the part again. rn refactors the part after the mend only where the mend changes its shape.

## [0.14.1] - 2026-12-02

### Fixed

- A `TODO:` that someone else wrote, such as one in a library that a build brings in, no longer stops rn from handing the work over to you. rn now holds the work back only for its own mark, `TODO(rn@ccpm):`, which it puts where a later task fills a part.

## [0.14.0] - 2026-11-30

### Changed

- **Breaking:** `/rn:on` is gone. `/rn:up` alone starts rn's work on a branch that holds none, and goes on with the work that the branch holds, so you never pick between two commands.
- rn's pull request holds only the changes of your work, as rn keeps its records of a task on the branch only while the task is under way, so your reviewers read only what the work changed. Work that stopped halfway goes on from its branch with `/rn:up`, as the branch holds the records of each task under way as of the last step.

### Fixed

- In `bypassPermissions` mode, a conversation that you or an AI start rn in with `/rn:up` no longer stops at an approval prompt of Claude Code that it can do without. Where the conversation, one of rn's roles, or another agent in it would wait for your approval, it writes the same step so that it needs none, such as an `rm` whose paths can't be empty, and never gets round the prompt another way, so a run goes on to its end without you. Where it can't write the step so, it leaves the step undone, asks you for it in the conversation, saying what it would do and why, and goes on with the rest. In any other mode, and in your other conversations, each prompt stays as it was.

## [0.13.0] - 2026-11-29

### Changed

- rn settles your request with you one question at a time, each with its recommendation, starting from what you've already settled. It asks nothing that your request, issue, or repository already says, and looks each fact up itself, so a clear request takes few questions.
- rn keeps each thing you settle as a decision of the work, the languages it talks and writes in among them, so no conversation asks it again.
- You hold the least that runs early: rn first puts every part in the shape it ends in, marked `TODO:` where a later task fills it, and hands it over once nothing it added is left marked. Each report says what's left and why the plan changed, in your terms, never in how it's made.
- You see each part you choose before anything rests on it, and a question to rn gets its answer with why, changing nothing.
- rn works on the branch you start it on, commits and pushes at each step, and opens its draft pull request in your repository's shape. A stop keeps what's half made, and after you update rn, `/rn:up` catches the work up to the new version.
- A kind of part with no best practice gets one proposed and kept in your repository, and an architecture settles the decisions its kind commonly needs, each with why the other options lost, so your developers don't each go their own way.
- Where AI evaluators still find something after two tries, rn mends it or leaves it itself, and asks you only where the mend would change something you decided.

## [0.12.0] - 2026-11-27

### Changed

- rn pushes its work to GitHub as it goes, so nothing stays only on your computer.
- Where AI evaluators still find something after two tries, rn asks you whether to mend it now, so you decide what you'd live with.
- rn refactors each deliverable and reviews its pull request before it proposes the merge, so reviewers meet a clean change.
- rn offers only ways to make your request whose license, upkeep, and standing hold.
- rn works in a worktree you agree to, so your own work stays as you left it.

## [0.11.0] - 2026-11-25

### Changed

- rn keeps only what your goal's people can't reach the goal without, and asks you only what your words and repository leave open.
- You sign off only the steps you choose to check, and you merge the pull request yourself.
- rn no longer needs Lane.

### Added

- An AI can start, pause, and pick up a run, so it can run rn in each worktree.

## [0.10.0] - 2026-11-22

### Changed

- You sign off a plan of the deliverables before rn makes any, and rn remakes each until its evaluators find it good for its people.
- rn works in its own worktree, so you keep working meanwhile.

## [0.9.0] - 2026-10-06

### Changed

- rn finds what you want behind your first words, and a user-like agent tries each result before you see it.

## [0.8.0] - 2026-07-07

### Added

- A session started under an older rn is brought up to date when you resume it.

## [0.7.0] - 2026-07-05

### Changed

- You sign off the plan, the approach, and the result, in place of each task.

## [0.6.0] - 2026-06-24

### Changed

- **Breaking:** the commands are `/rn:on`, `/rn:dn`, and `/rn:up`.

## [0.5.0] - 2026-06-24

### Changed

- **Breaking:** the commands are `/rn:rdy`, `/rn:brb`, and `/rn:bak`.

## [0.4.0] - 2026-06-15

### Changed

- An implementation expert writes each task, while the main assistant plans and reviews.

## [0.3.0] - 2026-06-15

### Changed

- rn no longer asks you about routine review fixes.

## [0.2.0] - 2026-06-14

### Added

- A draft pull request shows the plan before any work starts.

## [0.1.0] - 2026-06-13

### Added

- Goal-driven sessions that carry across conversations.
