# rn

rn is a Claude Code plugin that makes what you ask for, ready for the people you make it for.

![With Claude Code alone, you step in at every step: you prompt, review what it made, and have it redone, again and again. With rn, you give the purpose once, rn makes, tries, and mends by itself, and only the questions that are yours come to you.](images/overview.svg)

rn is for you when you have Claude Code make something in a GitHub repository for other people to
use. With it, you see what you asked for work early, and you decide only what's yours: you
answer its questions, and say how it works for you once you try it.

rn is below version 1.0, so what it does may still change from one version to the next.

## Non-goals

- rn doesn't put the deliverable in front of real people: you try it as they would, and its AI
  evaluators try what it builds before you do.
- rn doesn't make all of your request at once: it makes the least that runs for the need you pick,
  then asks whether to make each need left now or keep it in an issue.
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
for each invoice, and you want them to print it themselves. On a branch for this work, in Claude
Code, you type `/rn:up`, and tell rn what you want:

```text
A command that lets our accounting team print an invoice from a statement, without writing Python
```

rn reads your repository and looks up facts itself, such as the items that the law requires of an
invoice. It asks you only what's yours to decide, one question at a time: the languages, the models,
what you've already settled, the stages that the work goes through, and which parts you want to see
once made. Each question recommends an answer:

```text
[Hearing]

What should the first thing you try do?

1. Print one invoice from one statement file (recommended)
   Once it prints, your accounting team can try it on this month's statement, and the
   law's items, the issuer's details, and the guide grow on it one at a time
2. Print invoices with every item the law requires from the start
   It takes longer before you hold anything that runs
```

You type `1`. rn opens a draft pull request and designs the command. It makes the invoice's
template before the command, as you chose to see it first. Each message opens with the stages of
your work, the one it stands in now in square brackets:

```text
Hearing › Design › [Development and tests] › Refactoring › Inspection

The invoice's template is made.

Check its look on a sample invoice:

  sample-invoice.pdf

Type /rn:ty if it's enough, or /rn:gm followed by what to change.
```

You type `/rn:ty`. rn makes the command and the guide to its use, and AI evaluators try them as your
accounting team would. Then rn hands the work to you:

```text
Hearing › Design › [Development and tests] › Refactoring › Inspection

It's ready to try.

What it does: prints one invoice from one statement file
What it doesn't do yet: every item the law requires, the issuer's details kept, and a start
with the guide alone
What you check: you print an invoice from a statement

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

You type `1`. rn adds the law's items the same way, and you try the command again. In the end, your
accounting team's command prints an invoice with every item the law requires, two issues hold
the other needs, and you mark the pull request ready for review and merge it.

## How it works

rn puts in your hands, early, the least that runs for the one need you pick.

### "I can't spell out every detail up front, so it builds the wrong thing."

You don't spell it out. rn settles with you what your request leaves open, recommending an answer to
each question. Then you try what runs, and say what's off there, before rn builds more on it.

### "Does it ask a lot of questions before anything starts?"

rn asks nothing that your request, your issue, or your repository already says, and looks up each
fact itself. A request that settles what you want takes few questions, and one that leaves more open
takes more.

### "Does it work in a language other than English?"

Yes. You choose the language that rn talks in and the one it writes the work in.

### "Can you choose which model does what?"

Yes. As a work starts, rn asks which model each part runs on, and you can tell rn another for that
work at any time. It recommends Opus for the orchestrator, which you talk with and which judges, and
Sonnet for the generator, evaluator, fixer, refactorer, and inspector, to spend less of your usage.
Where you set `CLAUDE_CODE_SUBAGENT_MODEL_FORCE`, Claude Code runs all of them but the orchestrator
on one model instead.

### "Its output misses what this kind of work needs."

rn makes each deliverable by the best practice of its kind, such as one for a README. The
deliverable stays the least that runs, yet meets each condition that its kind needs.

### "It looks done, but the people it's for can't use it."

Before you try what development and tests build, AI evaluators try each deliverable with only what
its people have, never what rn meant, and rn mends what matters of what they find. Then you try it
yourself, while it's still small enough to change easily.

### "Can rn's work stop and go on later?"

Yes. rn pushes its work to GitHub as it goes. `/rn:dn` stops the work, and `/rn:up` picks it up
where it stopped, in any conversation. To drop the work for good, tell rn to call it off: it asks
what goes, such as its branch, and removes only what you confirm.

### "Does it change the repository's files, or merge on its own?"

It changes files only on the branch you start it on, where it commits and pushes as it goes. It
makes a branch or a worktree only when you ask for one, and never merges. A question that you ask
changes nothing: rn answers it, and waits for you to ask for a change.

## Documentation

- [Changelog](CHANGELOG.md): for you after an update, the changes in each version.
- [Issues](https://github.com/lovaizu/ccpm/issues): where you ask for help or report a fault.

## License

[MIT](LICENSE)
