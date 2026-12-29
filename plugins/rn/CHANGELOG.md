# Changelog

## [0.21.0] - 2026-12-29

### Changed

- Every part of rn now judges by the same five principles, such as building up the few things that your purpose needs and cutting the rest, so rn spends no time on trouble that keeps no one from it.
- rn now goes through each deliverable's use before designing it, to find where its people are at a loss.
- After rn makes a deliverable that the work rests on, another AI goes through its use and tests each doubt that's left where it would show.
- Every work now ends on whether your product's people came closer to its purpose than without the work.
- If an AI that uses your product with and without the work doesn't see its people closer to the purpose, rn changes the plan instead of asking you to merge.
- rn has an AI try what it refactors, as it does what it makes.
- rn tries each mend again where the problem showed, before it takes the mend as done.
- Before rn asks you to merge, an AI that made none of it reviews the whole pull request, looking where the best practices point, yours in `.rn/best-practices/` included. It reads again only what changes after that.
- What that AI and the one that uses your product find to keep people from the purpose is mended at once, or rn's message shows it to you as left, with the reason. What only needs tidying is tidied once at the end, and rn tells you what it left of that when you ask.
- Before rn makes or mends anything, it now looks at the whole for what your users meet now, what that lacks of the purpose, what the change reaches, whether it brings them to the purpose, and what new trouble it brings. Its request to merge tells you the same five, as seen on the real thing.
- After a mend of what the AI that uses your product found, rn has only that place, and what the mend reaches, tried again.
- When a mend brings new trouble or doesn't end its problem, rn goes back to the design in place of one more mend.
- rn asks you to try a user interface only where the work changes on purpose how it feels to use. For a fault, it shows you that the fault happened, was mended, and no longer happens.
- When rn makes the parts of one user story separately, it then has an AI go through the whole story, to find what fails only where those parts meet.
- rn mends a fault only once it knows the cause, so it takes the cause away instead of adding a rule for one case.
- A refactoring now also puts right what shows only across the whole code or set of documents.
- rn aims to write code with no comments or docstrings, except directives to tools, license notices, and a test's Given, When, and Then. It may still follow the comments of your code.
- The design that rn makes for code puts what changes together in one place.
- A design that rn makes moves your existing code, still working, into its new form, and leaves only new parts to write.
- When you ask for a change to a part of a README, a best practice, or a test of the whole product, rn leaves the rest as it stands.
- The user stories now stand in the product vision, `PRODUCT.md`, and the architecture strategy, `ARCHITECTURE.md`, holds only your choices about how to build and test the product.
- rn now puts `PRODUCT.md` and `ARCHITECTURE.md` in your product's folder, unless your repository already keeps them elsewhere.
- A best practice of yours in `.rn/best-practices/` can also say what its users are at a loss with, in `at_a_loss`, and how to try a deliverable, in `trial`.

### Fixed

- When rn asks you to merge, it leaves the pull request a draft for you to mark ready. It could mark it ready by itself before.
- If rn finishes every task before you agree to the way, its message now counts what's left to check before the merge, instead of saying that it hasn't divided the work yet.

## [0.20.0] - 2026-12-28

### Changed

- rn divides your work into parts that run at the same time, and divides it again as results come in.
- rn designs the whole from everything it's for, old and new, before it makes, improves, or mends anything, so your product isn't patched case by case.
- Each message of rn's now has one form, so you see at a glance where your work is, what you do now, what goes on and what for, and how much is left. Ask rn for anything more, such as how it goes about the work.
- The phases of your work are now inception, architecture, construction, refactoring, and inspection, and each message shows which of them your work leaves out.
- rn makes you one proposal as a work starts, on its purpose and the way it goes, and asks later only about what costs much to change: a technical choice that much is built on, a change of the purpose, or an act that can't be undone.
- rn no longer waits for your word at the end of a phase, so `/rn:ty` is only for a product with a user interface, which you try before the merge. An AI tries any other as its user would, and rn tells you the result as it proposes the merge.
- rn makes all that your request's purpose takes, trying the smallest version that runs first, and leaves a part out only on your word.
- rn no longer asks which languages and models to use. It talks in the language you write in, writes in your repository's, and runs its roles on Sonnet unless you name another.
- If you start a work on your default branch, rn makes a branch for it without asking.
- rn opens your work's draft pull request right after you agree to its proposal, so you can read the work as it grows.
- In a work that you started with an older rn, a question that it asked you still waits for your answer after you update.
- rn mends a fault that a run of a prompt showed without asking you first.
- rn clears the copies and tools that its parts put in your system's temporary folder once your work has passed its inspection.

## [0.19.0] - 2026-12-26

### Added

- As a work starts, rn asks which model each of its parts runs on, and you can name another for that work at any time.

### Changed

- rn thinks a change through before it proposes it, so it asks you only about ones you need, and tells you briefly what each is for and what it would affect.
- In `bypassPermissions` mode, the approval prompts that Claude Code still shows now reach you while rn runs, so if you want them turned down, add a [`PermissionRequest` hook](https://code.claude.com/docs/en/hooks#permissionrequest-decision-control) that denies them to your own Claude Code settings.
- The architecture document that rn makes is now the architecture strategy, アーキテクチャ方針 in Japanese.
- Each user story in the architecture strategy that rn makes now says why, as `As a <role>, I want <want>, so that <why>.`, and rn asks you only where what it reads points to different wants.
- The architecture strategy holds only how your whole product is built and tested to bring its user stories about, leaving out each branch, data field, and single file.
- rn changes the architecture strategy only where your work changes the product's scope, its components' roles, or its structure.
- The README that rn makes stays short as your product grows, holding only what a newcomer decides and starts by.
- The product vision that rn makes stays short as your product grows, holding only what its developers decide by.
- The code that rn makes for your product has tests that fail when a request calls an outside service more often than its result needs.
- rn designs and tests your product by its user stories, and its design says which part holds each piece of state and for how long.
- Where a tool checks your product's dependency direction, rn's design has it fail on each dependency against that direction.
- rn tries a prompt it makes at each point where the prompt's AI judges, before you try it whole on a real request, and fixes what a trial shows only once you agree.
- rn works on the parts of your work at the same time where that saves time, those of one feature or one large fix too, so you get the result sooner.
- A prompt that rn makes has its AI divide its work, one piece of it too, into parts done at the same time where that saves time, so you wait less for its result.

## [0.18.1] - 2026-12-23

### Fixed

- Long work that you leave to rn no longer stands still for hours, or gets made twice, after one of rn's roles has finished its part.

## [0.18.0] - 2026-12-23

### Changed

- rn asks you to agree to your work's purpose and intent at the hearing, or when you pick up an unfinished work from an older rn.

### Fixed

- However long your work runs, its plan stays short, and rn goes on as you mean without your pointing it out.

## [0.17.0] - 2026-12-13

### Added

- At the hearing, you choose the stages your work goes through, such as starting from a design you hold or trying a prototype first.
- A prototype that rn makes for speed goes through the design and the refactoring, where your work takes them.
- Each of rn's messages opens with the stages of your work's flow, marking the one it stands in, in the language you talk in.

### Changed

- The code and the architecture document that rn makes hold only what stays true as the code changes, such as the reason for a choice or the policy that sets a check's limits, never what the code does or a number that a check's configuration holds.
- A prompt that rn makes tells its AI what its result is for, and gives your values only where its AI decides in your place.
- rn builds each part of your work on the rules and documents it rests on, such as a CONTRIBUTING file, and plans from the start the change to each document and code it reaches, so no later task brings your README up to the finished code.
- The documents and code that rn hands over read easily for people, with nothing that AI tends to write too much of, and each view or story of an architecture document takes only as many figures as its reader takes in at once.
- rn, speaking Japanese, calls the architecture document アーキテクチャ文書, never 設計書.

### Fixed

- A conversation that picks your work up now finds only the plan that holds now, in your work's words now, not each decision the work ever made, and a try in your hands stays there when the work rewords its solution.
- Another plugin's agent or your own that shares a name with one of rn's roles, such as an evaluator, ends as its own plugin says, with no ask for rn's result.

## [0.16.0] - 2026-12-11

### Changed

- rn leads your work as you would, judging each turn from your purpose rather than from its own steps, so the first part it hands you is whole, and each point you raise after that takes one quick fix.

### Fixed

- Where rn runs its AI roles for different parts of your work side by side, each role now ends once its own result holds, so no role waits on another, and rn asks each role only for its own result.
- Where rn runs its AI roles for different parts of your work side by side, one role's end no longer removes the folder in which rn's AI evaluator of another part still tries that part, so each evaluator finishes its try.

## [0.15.0] - 2026-12-09

### Changed

- The code and the tests that rn makes hold a comment only for what the code can't say, such as the reason for a choice.

### Fixed

- rn no longer spends your time and usage making a finished part again.
- rn's AI evaluator now uses a best practice that your work makes in `.rn/best-practices/`, with no copying by hand.

## [0.14.2] - 2026-12-02

### Fixed

- A small mend after rn hands the work over to you, such as a rename, no longer waits while rn makes and checks the part again.

## [0.14.1] - 2026-12-02

### Fixed

- A `TODO:` that someone else wrote, such as one in a library, no longer stops rn from handing the work over to you.

## [0.14.0] - 2026-11-30

### Changed

- **Breaking:** `/rn:on` is gone, so run `/rn:up` both to start rn's work on a branch and to go on with it.
- rn's pull request shows your reviewers only what your work changed.

### Fixed

- In `bypassPermissions` mode, an rn run goes on to its end without stopping at an approval prompt, and asks you in the conversation only for a step it can't do without your approval.

## [0.13.0] - 2026-11-29

### Changed

- rn asks about your request one question at a time, each with its recommendation, and never asks what your request, issue, or repository already says.
- rn never asks again what you've settled, such as the languages it talks and writes in.
- You get the least that runs early, and each report says in your terms what's left and why the plan changed.
- You see each part you choose before anything rests on it, and rn answers your question with why, changing nothing.
- rn works and pushes on the branch you start it on, and after you update rn, run `/rn:up` to bring your work up to the new version.
- rn proposes a best practice for a kind of part that has none, and an architecture for the decisions that kind needs, both kept in your repository.
- Where AI evaluators still find something after two tries, rn asks you only if the mend would change something you decided.

## [0.12.0] - 2026-11-27

### Changed

- rn pushes its work to GitHub as it goes, so nothing stays only on your computer.
- Where AI evaluators still find something after two tries, rn asks you whether to mend it now.
- rn refactors each deliverable and reviews its pull request before it proposes the merge.
- To make your request, rn offers only ways whose license, upkeep, and standing hold.
- rn works in a worktree you agree to, apart from your own work.

## [0.11.0] - 2026-11-25

### Changed

- rn makes only what your goal's people need, and asks you only what your words and repository leave open.
- You sign off only the steps you choose to check, and you merge the pull request yourself.
- rn no longer needs Lane.

### Added

- An AI can start, pause, and pick up an rn run in each worktree.

## [0.10.0] - 2026-11-22

### Changed

- You sign off a plan before rn makes anything, and rn remakes each part until its evaluators pass it.
- rn works in its own worktree, so you keep working meanwhile.

## [0.9.0] - 2026-10-06

### Changed

- rn finds what you want behind your first words, and a user-like agent tries each result before you see it.

## [0.8.0] - 2026-07-07

### Added

- rn brings a session that an older rn started up to date when you resume it.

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

- Each task's work reaches your branch as plain commits with one completion marker per task, so the history reads easily.

## [0.3.0] - 2026-06-15

### Changed

- rn no longer asks you about routine review fixes.

## [0.2.0] - 2026-06-14

### Added

- A draft pull request shows the plan before any work starts.

## [0.1.0] - 2026-06-13

### Added

- Goal-driven sessions that carry across conversations.
