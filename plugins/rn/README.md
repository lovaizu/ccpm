# rn

rn is a Claude Code plugin that makes what you ask for, ready for the people you make it for.

![With Claude Code alone, you step in at every step: you prompt, review what it made, and have it redone, again and again. With rn, you give the purpose once, rn makes, tries, and mends by itself, and only the questions that are yours come to you.](images/overview.svg)

rn is for you when you have Claude Code make something in a GitHub repository for other people to
use. With it, you see what you asked for work early, and you decide only what's yours: you
correct one proposal of what it makes, and say how it works for you once you try it.

rn makes the first working slice of a request, and once you've tried it, grows it one addition
at a time, for each need you choose to make now.

## Non-goals

- rn doesn't put the deliverable in front of real people: you try it as they would, and its AI
  evaluators try what it builds before you do.
- rn doesn't make all of your request at once: it makes the least that runs for the need you pick.
- rn doesn't make a small change faster than Claude Code alone: for a one-line fix, ask Claude Code.
- rn doesn't mark its pull request ready or merge it: it proposes the merge, and leaves both to
  you.

## Requirements

- macOS or Linux: `uname` shows it.
- Claude Code 2.1.328 or later: `claude --version` shows it.
- Python 3.9 or later, run as `python3`: `python3 --version` shows it.
- Git: `git --version` shows it.
- The GitHub command-line tool `gh`, logged in: `gh auth status` shows `Logged in to github.com`.
- A GitHub repository you can push to: at its root, `gh repo view --json viewerPermission` shows
  `WRITE`, `MAINTAIN`, or `ADMIN`.

## Installation

```console
claude plugin marketplace add lovaizu/ccpm
claude plugin install rn@ccpm
```

On the branch you want the work on, in Claude Code, `/rn:up` asks what it can help with.

## Walkthrough

At the end, you hold a command that prints an invoice from your accounting team's statement, made
before anything else of the request.

No end-to-end run of this version records this work yet. Your accounting team asks a developer
for each invoice, and you want them to print it themselves. At your repository's root in Claude
Code, you type:

```text
/rn:up
```

rn shows:

```text
What can I help with? An issue number or a line on what you want to do is enough.
```

You type:

```text
A command that lets our accounting team print an invoice from a statement, without writing Python
```

rn reads your repository, then settles the languages first. From here on, each of its messages
opens with the stages of your work, the one it stands in now in square brackets:

```text
[Hearing]

I'll talk with you in English, as you wrote, and write the work in English, as your repository is.

1. Both in English (recommended)
   Your words and your repository's files are in English.
2. Another language for either
   Type which.
```

You type `1`. rn asks which model each part runs on:

```text
[Hearing]

Which model does each part of this work run on?

1. Opus for me, the orchestrator, and Sonnet for every other role: the generator, evaluator,
   fixer, refactorer, and inspector (recommended)
   I judge the work, so Opus keeps its quality, and the others spend less of your usage
2. Other models
   Type which part runs on which.
```

You type `1`. rn asks what you've already settled:

```text
[Hearing]

What have you already settled of it, such as who uses it, what it reads, or how it's made?
```

You type:

```text
It reads the CSV that our accounting software exports
```

rn settles the rest with you one question at a time, each recommending an answer with the reason
for it. It looks up each fact itself, such as the items that the law requires of an invoice:

```text
[Hearing]

What should the first thing you try do?

1. Print one invoice from one statement file (recommended)
   Once it prints, your accounting team can try it on this month's statement, and the
   law's items, the issuer's details, and the guide grow on it one at a time
2. Print invoices with every item the law requires from the start
   It takes longer before you hold anything that runs
```

You type `1`. rn asks which stages the work goes through, from its basic flow: hearing,
requirements, design, development and tests, refactoring, and inspection:

```text
[Hearing]

Which stages after this hearing does the work go through?

1. Design, development and tests, refactoring, and inspection (recommended)
   Nothing of what's asked is unknown, as the statement's CSV and the law's items are known, so
   no prototype needs trying before the design
2. Requirements with a prototype first, then the same
   You try a rough command and read its architecture before the design, where what's asked is
   still open
```

You type `1`. rn asks of the parts it takes:

```text
[Hearing]

It takes five parts, as this is new: the command's software design and test design, the invoice's
template, the invoice command, and the guide to its use. Which of them do you want to see once
made?

1. The template (recommended)
   The invoice's look is your accounting team's call, so seeing it before the command saves
   rework
2. None, until the whole is ready to try
```

You type `1`. rn keeps each answer as a decision of the work, opens its draft pull request, lays
out the command's software design and test design, and then makes the invoice's template before
the command. It shows the template to you before anything rests on it:

```text
Hearing › Design › [Development and tests] › Refactoring › Inspection

The invoice's template is made.

Check its look on a sample invoice:

  sample-invoice.pdf

Type /rn:ty if it's enough, or /rn:gm followed by what to change.
```

You type `/rn:ty`. Each time a task is done, rn tells you what's left, and each change to the plan
with why, so you can say at once what's off:

```text
Hearing › Design › [Development and tests] › Refactoring › Inspection

The invoice command is made.

Left:
- Write the guide to its use

Change to the plan: added a task for a statement with an empty column, as the sample statement
has one.

Nothing needs you now.
```

Once AI evaluators have tried it as your accounting team would, rn hands it to you:

```text
Hearing › Design › [Development and tests] › Refactoring › Inspection

It's ready to try.

What it does: prints one invoice from one statement file
What it doesn't do yet: every item the law requires, the issuer's details kept, and a start
with the guide alone
What you check: with the guide alone, you print an invoice from a statement

  invoice sample-statement.csv

Type /rn:ty if it's enough, or /rn:gm followed by what to change.
```

You run it, and the printer gives one invoice with the customer, the lines, and the total. You
type `/rn:ty`. rn refactors the pull request whole, so that people read it easily, then reviews
it, and asks what happens to the needs not made yet:

```text
Hearing › Design › Development and tests › Refactoring › Inspection

The pull request passed its review, and one invoice prints from one statement file.

What happens to the rest: every item the law requires, the issuer's details kept, and a start with
the guide alone?

1. Make every item the law requires now, and keep the other two in issues (recommended)
   Without them, your accounting team can't send its invoices at month end as they are
2. Keep all three in issues
```

You type `1`. rn asks again which stages the law's items go through, grows the command to hold
them the same way, one addition, and hands it to you to try. You type `/rn:ty` again, and once its
refactoring and inspection are over, rn shows:

```text
Hearing › Design › Development and tests › Refactoring › Inspection

The issuer's details and the start with the guide alone are kept in issues:
https://github.com/lovaizu/playground/issues/39, https://github.com/lovaizu/playground/issues/40

Mark the pull request ready for review, then merge it: https://github.com/lovaizu/playground/pull/38
```

You mark the pull request ready for review, and merge it.

## How it works

rn puts in your hands, early, the least that runs for the one need you pick.

### "I can't spell out every detail up front, so it builds the wrong thing."

You don't spell it out. rn reads your words, your issue, and your repository, asks what you've
already settled, and settles the rest with you one question at a time, recommending an answer to
each. Then you try what runs, and say what's off there.

### "Does it ask a lot of questions before anything starts?"

No. rn asks nothing that your request, your issue, or your repository already says, and looks up
each fact itself. A request that settles what you want takes few questions, and one that leaves
more open takes more, the goal first.

### "A question to it turns into a change."

No. rn answers a question with why, from what it planned and what it made, and changes nothing
until you ask for a change.

### "I see the parts only at the end, and the rework piles up."

No. rn names each thing it makes, the files where they exist, and asks which ones you want to see
as soon as they're made, recommending those whose rework would cost most later. rn waits for your
word on each before it makes what rests on it.

### "It builds the whole request before anything runs."

No. rn makes the least that runs, through every kind of deliverable it needs at once, and hands it
to you before it makes more.

### "Does it work in a language other than English?"

Yes. rn first settles with you the language it talks in and the one it writes the work in,
recommending yours and your repository's, and keeps both for every conversation on the work.

### "Can you choose which model does what?"

Yes. As a work's hearing starts, rn asks which model each part runs on, unless the request that
starts rn already names them. The parts are:

- The orchestrator, which you talk with and which judges
- The generator, which makes each deliverable
- The evaluator, which tries it as its people would
- The fixer, which mends a problem in it
- The refactorer, which makes it easier to read
- The inspector, which reviews the pull request

rn recommends Opus for the orchestrator, to keep the quality of what it judges, and Sonnet for every
other role, to spend less of your usage. To change one later, tell rn, such as
`Run this work's evaluator on opus`. What you say holds for that work alone, after a stop too.

The models hold over what your Claude Code settings give each part, except where you set
`CLAUDE_CODE_SUBAGENT_MODEL_FORCE`, which forces one model on every role. rn can't switch the model
of the conversation that you talk with it in: where that isn't the orchestrator's, rn asks you to
switch it by `/model`.

### "Does it show how far it has come?"

Yes. Each of rn's messages opens with the stages you chose for your work, the one it stands in now
in square brackets, and says what waits on you:

```text
Hearing › Design › [Development and tests] › Refactoring › Inspection
```

Each time a task is done, rn also tells you what's left before you can try it, and each change to
the plan with why. It shows no count of tasks, as they change while rn finds what the work takes.

### "Its output misses what this kind of work needs."

rn makes each deliverable by the best practice of its kind, such as one for a README, and meets
each of its necessary conditions, while what it makes stays the least.

### "It looks done, but the people it's for can't use it."

Before you see what development and tests build, AI evaluators try each deliverable with only what
its people have, never what rn meant. rn decides on its own whether to mend what they still find,
and asks you only where the mend would change something you decided, or where a run of a prompt
showed a fault, which rn mends only once you agree to the fix. Then you try it yourself. Once you
say it's enough, rn refactors the pull request whole, so that people read it easily, then reviews it
as its author would before asking others to.

In the requirements, no AI evaluator tries the prototype or reads the architecture before you do,
as only you know whether they lay out what you ask for.

### "Does it drop part of the request?"

No. Each need that you or the issue named stays on the list. Once you've tried what runs, rn
proposes for each one left whether to make it now or keep it in an issue.

### "Can rn's work stop and go on later?"

Yes. rn pushes its work to GitHub as it goes, so nothing stays only on your computer. `/rn:dn`
stops the work once what it's writing is whole, and `/rn:up` picks it up where it stopped, in any
conversation.

### "Can rn's work be called off?"

Yes. Say so, such as `Call it off`. rn asks what goes, such as its pull request and its branch, and
removes only what you confirm.

### "Does it change the repository's files, or merge on its own?"

It changes them only on the branch you start it on, where it commits and pushes its work as it
goes. rn makes a branch or a worktree only when you ask for one, and leaves the ready mark and the
merge to you.

## Documentation

- [Changelog](CHANGELOG.md): for you after an update, the changes in each version.
- [Issues](https://github.com/lovaizu/ccpm/issues): where you ask for help or report a fault.

## License

[MIT](LICENSE)
