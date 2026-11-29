# rn

rn is a Claude Code plugin that makes what you ask for, ready for the people you make it for.

rn is for you when you have Claude Code make something in a GitHub repository for other people to
use. With it, you see what you asked for work early, and you decide only what's yours: you
correct one proposal of what it makes, and say how it works for you once you try it.

rn makes the first working slice of a request, and once you've tried it, grows it one addition
at a time, for each need you choose to make now.

## Non-goals

- rn doesn't put the deliverable in front of real people: you try it as they would, and its AI
  evaluators read it before you do.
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

On the branch you want the work on, in Claude Code, `/rn:on` asks what it can help with. Where
that branch isn't one for the work, such as the default branch, rn asks you what to do first.

## Walkthrough

At the end, you hold a command that prints an invoice from your accounting team's statement, made
before anything else of the request.

This work is the one that rn's architecture draws. No end-to-end run of this version records it
yet. Your accounting team asks a developer for each invoice, and you want them to print it
themselves. At your repository's root in Claude Code, you type:

```text
/rn:on
```

rn shows:

```text
What can I help with? An issue number or a line on what you want to do is enough.
```

You type:

```text
A command that lets our accounting team print an invoice from a statement, without writing Python
```

rn reads your repository, then settles the languages first:

```text
I'll talk with you in English, as you wrote, and write the work in English, as your repository is.

1. Both in English (recommended)
   Your words and your repository's files are in English.
2. Another language for either
   Type which.
```

You type `1`. rn then shows what it would make, in one message:

```text
Here's how I'd go. Correct only what's off.

Goal: your accounting team prints its own invoices at month end, without asking a developer
  Read from your request: "A command that lets our accounting team print an invoice from a
  statement, without writing Python"

Plan: make 1 first (recommended)
  Once it prints, your accounting team can issue its invoices at month end on its own
  1. Prints one invoice from a statement file
  2. Holds every item that the law requires of an invoice
  3. Needs no issuer details typed in each time
  4. Starts with the guide alone
  2 to 4: once you've tried 1, we decide whether to make each now or keep it in an issue
  How 1 is made: an invoice command that prints one invoice from a statement file
  What you check: your accounting team prints an invoice from a statement with the guide alone

What gets made: three parts, as this is new
  1. The invoice's template
  2. The invoice command
  3. The guide to its use
  I'll show you 1 once it's made (recommended)
  The invoice's look is your accounting team's call, so seeing it before the command saves rework

Assumed: the users are your accounting team (from "our accounting team" in your request)

Type "OK" to go on, or type what to change.
```

You type `OK`. rn makes the invoice's template first, and shows it to you before anything rests
on it:

```text
The invoice's template is made.

Check its look on a sample invoice:

  sample-invoice.pdf

Type /rn:ty if it's enough, or /rn:gm followed by what to change.
```

You type `/rn:ty`. Each time a task is done, rn tells you what's left, and each change to the plan
with why, so you can say at once what's off:

```text
The invoice command is made.

Left:
- Write the guide to its use

Change to the plan: added a task for a statement with an empty column, as the sample statement
has one.

Nothing needs you now.
```

Once AI evaluators have tried it as your accounting team would, rn hands it to you:

```text
It's ready to try.

What it does: prints one invoice from one statement file
What it doesn't do yet: 2 to 4
What you check: with the guide alone, you print an invoice from a statement

  invoice sample-statement.csv

Type /rn:ty if it's enough, or /rn:gm followed by what to change.
```

You run it, and the printer gives one invoice with the customer, the lines, and the total. You
type `/rn:ty`. rn checks the pull request whole, then asks what happens to the needs not made
yet:

```text
The pull request passed its review, and 1 is made.

What happens to 2 to 4, which weren't chosen?

1. Make 2 now, and keep 3 and 4 in issues (recommended)
   Without 2, your accounting team can't send its invoices at month end as they are
2. Keep all in issues
```

You type `1`. rn grows the command to meet 2 the same way, one addition, and hands it to you
to try. Once you type `/rn:ty` again, it asks of 3 and 4, and you keep both in issues. rn shows:

```text
3 and 4 are kept in issues: https://github.com/lovaizu/playground/issues/39,
https://github.com/lovaizu/playground/issues/40

Mark the pull request ready for review, then merge it: https://github.com/lovaizu/playground/pull/38
```

You mark the pull request ready for review, and merge it.

## How it works

rn puts in your hands, early, the least that runs for the one need you pick.

### "I can't spell out every detail up front, so it builds the wrong thing."

You don't spell it out. rn reads your words, your issue and its earlier work, and your
repository, and proposes the goal it reads you're after, with the words of yours it rests on, the
way to it, and what it makes, marking what it had to assume. You correct only what's off, then try
what runs, and say what's off there.

### "Does it ask a lot of questions before anything starts?"

No. rn asks nothing that your request, your issue, or your repository already says. Where your
issue already says what you want, one proposal comes first, and once you agree, rn starts. A
request that leaves more open takes a few proposals, the goal first.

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

Yes. rn talks in your language and writes in your repository's, asking only where they disagree.

### "Does it show how far it has come?"

Yes. Each time a task is done, rn tells you what's left before you can try it, and each change to
the plan with why. It shows no count, as the tasks change while rn finds what the work takes.

### "Its output misses what this kind of work needs."

rn makes each deliverable by the best practice of its kind, such as one for a README, and meets
each of its necessary conditions, while what it makes stays the least.

### "It looks done, but the people it's for can't use it."

Before you see it, AI evaluators try each deliverable with only what its people have, never what
rn meant. Where they still find something after two tries, rn shows it to you in your terms and
asks whether to mend it now. Then you try it yourself.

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

No. rn works on the branch you start it on, makes a branch or a worktree only when you ask for one,
and leaves the ready mark and the merge to you.

## Documentation

- [Changelog](CHANGELOG.md): for you after an update, the changes in each version.
- [Issues](https://github.com/lovaizu/ccpm/issues): where you ask for help or report a fault.

## License

[MIT](LICENSE)
