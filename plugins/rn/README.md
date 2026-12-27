# rn

rn is a Claude Code plugin that makes what you ask for, ready for the people you make it for.

![With Claude Code alone, you step in at every step: you prompt, review what it made, and have it redone, again and again. With rn, you give the purpose once, rn makes, tries, and mends by itself, and only the questions that are yours come to you.](images/overview.svg)

rn is for you when you have Claude Code make something in a GitHub repository for other people to
use. With it, you try an early version of what you asked for, and decide only what's yours: you
answer rn's questions, and say how that version works for you.

rn is below version 1.0, so what it does may still change from one version to the next.

## Non-goals

- rn doesn't put what it makes in front of real people: its AI evaluators try what it builds, and
  then you try it as those people would.
- rn doesn't make all of your request at once: it makes the smallest version that runs for the one
  need you pick, then asks whether to make each remaining need now or keep it in an issue.
- rn doesn't make a small change faster than Claude Code alone: for a one-line fix, ask Claude Code.
- rn doesn't mark its pull request ready or merge it: it proposes the merge, and leaves both to you.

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

In Claude Code, on the branch you want the work on, type `/rn:up`. rn asks what it can help with.

## Walkthrough

At the end, you have a command that prints an invoice from your accounting team's statement, made
before the rest of the request.

No end-to-end run of this version has recorded this walkthrough yet.

Your accounting team asks a developer for each invoice, and you want the team to print its own. In
Claude Code, on a branch for this work, you type `/rn:up` and tell rn what you want:

```text
A command that lets our accounting team print an invoice from a statement, without writing Python
```

rn reads your repository and looks up facts itself, such as the items that the law requires of an
invoice. It asks you only what's yours to decide, one question at a time: the languages, the models,
what you've already settled, the stages of the work, and which parts you want to see once made. Each
question recommends an answer:

```text
[Hearing]

What should the first thing you try do?

1. Print one invoice from one statement file (recommended)
   Once it prints, your accounting team can try it on this month's statement, and the
   law's items, the issuer's details, and the guide grow on it one at a time
2. Print invoices with every item the law requires from the start
   It takes longer before you hold anything that runs
```

You type `1`. rn opens a draft pull request and designs the command. As you chose to see the
invoice's template first, rn makes it before the command. Each message opens with the stages of your
work, with the current one in square brackets:

```text
Hearing › Design › [Development and tests] › Refactoring › Inspection

The invoice's template is made.

Check its look on a sample invoice:

  sample-invoice.pdf

Type /rn:ty if it's enough, or /rn:gm followed by what to change.
```

You type `/rn:ty`. rn makes the command and its guide, and AI evaluators try them as your accounting
team would. Then rn hands the work to you:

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

You run the command, and it prints one invoice with the customer, the lines, and the total. You type
`/rn:ty`. rn refactors the whole pull request so that people read it easily, and reviews it. Then rn
asks what to do with the remaining needs:

```text
Hearing › Design › Development and tests › Refactoring › Inspection

The pull request passed its review, and one invoice prints from one statement file.

What happens to the rest: every item the law requires, the issuer's details kept, and a start with
the guide alone?

1. Make every item the law requires now, and keep the other two in issues (recommended)
   Without them, your accounting team can't send its invoices at month end as they are
2. Keep all three in issues
```

You type `1`. rn adds the law's items the same way, and you try the command again. It now prints an
invoice with every item the law requires, and two issues hold the other needs. You mark the pull
request ready for review and merge it.

## How it works

rn gives you, early, the smallest version that runs for the one need you pick.

### "I can't spell out every detail up front, so it builds the wrong thing."

You don't have to. rn asks you about what your request leaves open, and recommends an answer to each
question. Then you try what runs, and say what's wrong with it before rn builds more on it.

### "Does it ask a lot of questions before anything starts?"

The more your request settles, the fewer questions rn asks. It asks nothing that your request, your
issue, or your repository already says, and looks up each fact itself.

### "Does it work in a language other than English?"

Yes. You choose the language that rn talks in and the one it writes the work in.

### "Can you choose which model does what?"

Yes. When the work starts, rn asks which model each part of rn runs on, and you can change any of
them for that work at any time by telling rn. rn recommends Opus for the orchestrator, which talks
with you and judges. For the planner, generator, evaluator, fixer, refactorer, and inspector, it
recommends Sonnet, to spend less of your usage. If you set `CLAUDE_CODE_SUBAGENT_MODEL_FORCE`,
Claude Code runs these six on one model instead.

### "Its output misses what this kind of work needs."

rn makes each deliverable, such as a README, by the best practice of its kind. The deliverable stays
the smallest version that runs, yet meets each condition that its kind needs.

### "It looks done, but the people it's for can't use it."

Before you try what the development and tests stage builds, AI evaluators try each deliverable. They
have only what the people it's for have, and aren't told what rn meant. rn mends the faults they
find that matter, and asks you first where a run of a prompt showed the fault. Then you try the
deliverable yourself, while it's still small enough to change easily.

### "Can rn's work stop and go on later?"

Yes. rn pushes its work to GitHub as it goes. `/rn:dn` stops the work, and `/rn:up` picks it up
where it stopped, in any conversation. To drop the work for good, tell rn to call it off. rn asks
what to remove, such as the work's branch, and removes only what you confirm.

### "Does it change the repository's files, or merge on its own?"

rn changes files only on the branch you start it on, where it commits and pushes as it goes. It
makes a branch or a worktree only when you ask for one, and never merges. When you ask a question,
rn answers it, and changes nothing until you ask for a change.

## Documentation

- [Changelog](CHANGELOG.md): for you after an update, the changes in each version.
- [Issues](https://github.com/lovaizu/ccpm/issues): where you ask for help or report a fault.

## License

[MIT](LICENSE)
