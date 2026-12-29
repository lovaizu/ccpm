# rn

rn is a Claude Code plugin that makes what you ask for, ready for the people you make it for.

![With Claude Code alone, you step in at every step: you prompt, review what it made, and have it redone, again and again. With rn, you give the purpose once, rn makes, tries, and mends by itself, and only the questions that are yours come to you.](images/overview.svg)

rn is for you when you have Claude Code make something in a GitHub repository for other people to
use. With it, you agree once to what the work is for and how it goes, then decide only what costs
much to change later.

rn is below version 1.0, so what it does may still change from one version to the next.

## Non-goals

- rn doesn't put what it makes in front of real people: an AI tries it as those people would, and
  where the work changes on purpose how a user interface feels to use, you try it too.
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

At the end, you have a command that prints an invoice from your accounting team's statement.

No end-to-end run of this version has recorded this walkthrough yet.

Your accounting team asks a developer for each invoice, and you want the team to print its own. In
Claude Code, on a branch for this work, you type `/rn:up` and tell rn what you want:

```text
A command that lets our accounting team print an invoice from a statement, without writing Python
```

rn starts on what no answer of yours could change, and looks up facts itself, such as the items that
the law requires of an invoice. It also makes you one proposal. Each message of rn's has this form:
where the work is, what you do now, what goes on and what for, and what's left.

```text
**[Inception]** › **[Architecture]** › **[Construction]** › Refactoring › Inspection
The purpose, the intent, and the way of going about the work are settled.
The direction and structure of the whole are looked at anew, and the architecture is updated.
The deliverables are made and tested, in line with the architecture.

**For you**
Are this understanding and this way right? Tell me about anything that isn't.
- **Purpose:** let the accounting team print an invoice from a statement
- **Intent:** they don't have to ask a developer for each invoice
- **Way:** a command that prints one plain invoice is tried first, then the law's items and the
  guide are added beside each other
- **Why this way:** whether the team's statements hold all that an invoice needs shows only once
  one is printed, and the rest is built on it

**In progress**
- Architecture design: so that the change fits the existing architecture
- Look at the law's items: so that each invoice holds what it has to

**Left:** shown once the work is broken down into tasks
```

You type `yes`. rn opens a draft pull request, and asks about one choice that the rest builds on:

```text
Inception › **[Architecture]** › **[Construction]** › Refactoring › Inspection
The direction and structure of the whole are looked at anew, and the architecture is updated.
The deliverables are made and tested, in line with the architecture.

**For you**
Which library writes the PDF?

1. ReportLab (recommended): it needs nothing beside Python, so your team installs one thing
2. WeasyPrint: its templates are HTML, which your developers know, but each computer needs more
   installed

**In progress**
- Look at the law's items: so that each invoice holds what it has to

**Left:** shown once the work is broken down into tasks
```

You type `1` and do something else. rn makes the command, the law's items, and the guide, as many of
them at the same time as it can. AI evaluators try them:

```text
Inception › Architecture › **[Construction]** › Refactoring › Inspection
The deliverables are made and tested, in line with the architecture.

**For you:** nothing now

**In progress**
- The command: so that the team prints an invoice by itself
- The guide: so that a first-time user needs no one's help

**Left:** 5 tasks (the first invoice, which the rest builds on)
```

As the work changes no user interface, an AI then plays your accounting team, printing an invoice
from a statement with the guide alone. Then rn proposes the merge:

```text
Inception › Architecture › Construction › Refactoring › **[Inspection]**
The whole is tried as its users would, and checked for whether it can be merged.

**For you**
Mark the pull request ready and merge it: https://github.com/example/invoices/pull/12

Your accounting team can print its own invoices, with every item that the law requires.
What the try showed: with the guide alone, an invoice printed from last month's statement in one
command, and its total matched
What stays short: it reads only the statement format that the team uses now

**In progress:** nothing now

**Left:** 0 tasks
```

You mark the pull request ready for review and merge it.

## How it works

rn works from the purpose that you agree to. It builds up only what the people it's for can't reach
that purpose without, and tries the smallest version that runs before it builds on it.

### "I can't spell out every detail up front, so it builds the wrong thing."

You don't have to. rn puts what your request is for into a sentence or two for you to agree to, and
works out the details from it.

### "Does it ask a lot of questions before anything starts?"

No. It makes one proposal, on the purpose and the way of the work, and starts meanwhile on what your
answer can't change. Later, it asks only what's yours to decide, such as a technical choice that
much is built on, a change of the purpose, an act that can't be undone, or the merge. It asks
nothing that your request or your issue already says.

### "Does it work in a language other than English?"

Yes. rn talks in the language that you write in, and writes the work in your repository's.

### "Can you choose which model does what?"

Yes. You can choose for one work at any time by telling rn. The orchestrator, which talks with you
and judges, runs on your conversation's model, which you choose with `/model`. Opus suits it. The
architect, which works by all that you said, takes the same model. The decomposer, generator,
evaluator, fixer, refactorer, inspector, and acceptance-tester run on Sonnet, to spend less of your
usage. If you set `CLAUDE_CODE_SUBAGENT_MODEL_FORCE`, Claude Code runs these seven on one model
instead.

### "Each change is patched on, and the whole gets messy."

rn designs before it makes, improves, or mends anything. An AI that does only this puts what's new
together with what the product is already for, and lays out the whole again where it no longer fits.
When something new comes up, only what stands on it is made again, and the rest goes on.

### "Its output misses what this kind of work needs."

rn makes each deliverable, such as a README, by the best practice of its kind, which says where such
work tends to fail its people. rn takes care of each of those places that matters to your purpose,
and leaves the rest out.

### "It looks done, but the people it's for can't use it."

Before rn makes or mends a deliverable, an AI goes through its use as things stand, as the people
it's for would, to find where they're at a loss. After rn makes a deliverable that the work rests
on, an AI evaluator that isn't told what rn meant goes through its use with only what those people
have. It runs nothing yet, and writes down the few places where the deliverable may keep them from
the purpose. Only where there's such a place does an evaluator start again, to test each one just
where it would show. Where several tasks make what one use needs, such as a command and its guide,
an evaluator also goes through that use after those tasks finish.

rn mends a fault that keeps those people from the purpose once it knows the cause, and tests that
place again, with what the mend reaches. Where a mend brings new trouble, rn goes back to the design
of the whole instead of mending on top. What only needs tidying waits, and is tidied once at the
end. At the end of the work, an AI uses the whole as those people would, and judges whether it
brought them closer to your purpose. Where the work changes on purpose how a user interface feels to
use, you then try it yourself, and type `/rn:ty` if it's enough, or `/rn:gm` followed by what to
change.

### "Can rn's work stop and go on later?"

Yes. rn pushes its work to GitHub as it goes. `/rn:dn` stops the work, and `/rn:up` picks it up
where it stopped, in any conversation. To drop the work for good, tell rn to call it off. rn asks
what to remove, such as the work's branch, and removes only what you confirm.

### "Does it change the repository's files, or merge on its own?"

rn changes files only on the work's own branch, where it commits and pushes as it goes. If you start
it on your default branch, it makes a branch for the work. It never merges. When you ask a question,
rn answers it, and changes nothing until you ask for a change.

## Documentation

- [Changelog](CHANGELOG.md): for you after an update, the changes in each version.
- [Issues](https://github.com/lovaizu/ccpm/issues): where you ask for help or report a fault.
- [Product vision](PRODUCT.md) and [architecture strategy](ARCHITECTURE.md): for those who change
  rn, why rn exists and the choices that hold for the whole of it.

## License

[MIT](LICENSE)
