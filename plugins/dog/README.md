# dog

dog is a Claude Code plugin that readies a worktree for each piece of your work, starts
[rn](https://github.com/lovaizu/ccpm/blob/main/plugins/rn/README.md) in it with all that you said
once, and keeps where each piece stands in a private GitHub repository of yours.

![Without dog, you ready each worktree yourself and tell each rn session again what you value, what you check, and how your work goes. With dog, dog readies each worktree with rn started and given all you said once, and you talk with each rn session yourself.](images/overview.svg)

dog is in development: what it does may still change.

dog is for you when you have rn make several things at once in your GitHub repositories, talk
each one through with rn yourself, and go on with that work across conversations and computers.
With it, you say once what you value, what you check before each merge, and how your work goes,
and every piece goes by it without your saying it to that piece again. A new conversation on any
of your computers picks each piece up where it stood, and dog mends each CI failure on a piece's
pull request without you.

## Non-goals

- dog doesn't answer rn for you: you talk with each piece's rn in the piece's own session, and dog
  takes no part in that talk.
- dog doesn't make a piece of your work: rn makes each. dog makes only the mend of a CI failure,
  apart from the work that fails.
- dog doesn't mark a piece's pull request ready or merge it: you do. A mend of a CI failure is the
  one exception: dog merges it into the failing branch, never into main, once an evaluator found
  no fault in it, and asks you nothing.
- dog doesn't review a piece's pull request unless you ask for a review in the piece's session.
  Nor does it weigh the review for you: it hands the review to the session as it came, and you
  weigh it there with rn.
- dog doesn't mend a CI failure whose cause CI's records don't show, nor one that the pull
  request's plan expects. It reports each failure that only you can settle to the piece's session.
- dog doesn't watch CI while no conversation of dog runs, nor the pull requests that no piece of
  yours holds: the next `/dog:up` meets each failure that stands on a piece's pull request.
- dog doesn't tell a running session that you changed what you said once: rn there gets the
  change at its next start, or when Claude Code compacts or clears the session's context.
- dog doesn't keep a rule for each case that you correct, nor turn how one piece went into how
  every piece goes: what holds for every piece changes only when you say so.
- dog doesn't keep a secret, such as a token, a key, or a password: it refuses to write one to
  your private repository.
- dog doesn't run one piece on two computers at once: a piece moves to another computer only once
  `/dog:dn` has left all it made on GitHub.
- dog doesn't carry a worktree from one computer to another: `/dog:dn` keeps each piece's worktree
  on its computer, and another computer starts the piece in a new worktree from all it pushed, so
  what git ignores, such as a local `.env`, stays where you left it.

## Requirements

- macOS or Linux: `uname` shows it.
- Claude Code 2.1.346 or later: `claude --version` shows it.
- Python 3.9 or later, run as `python3`: `python3 --version` shows it.
- Git: `git --version` shows it.
- The GitHub command-line tool `gh`, logged in: `gh auth status` shows `Logged in to github.com`.
- A private GitHub repository of yours that holds nothing else, for dog to keep your work in,
  such as one made by `gh repo create double --private`:
  `gh repo view <owner>/<name> --json visibility,viewerPermission` shows `PRIVATE`, and `WRITE`,
  `MAINTAIN`, or `ADMIN`.
- What [rn](https://github.com/lovaizu/ccpm/blob/main/plugins/rn/README.md#requirements) needs, for
  each repository that you have rn work in.
- What each of those repositories' own developer documents need for its setup, such as a tool
  manager that installs its tools, as dog runs that setup in each piece's worktree.
- Optionally, herdr, for each piece's session to run in herdr, where you open it:
  `herdr --version` shows it. Without herdr, each runs as a background session of Claude Code.

## Installation

On each of your computers, install dog:

```console
claude plugin marketplace add lovaizu/ccpm
claude plugin install dog@ccpm
```

The install ends with `Successfully installed plugin: dog@ccpm (scope: user) (+ 1 dependency:
rn)`, as it installs rn with dog.

In Claude Code, `/dog:up` starts dog, and it tells you where each piece of your work stands and
where to talk with each. At its first start on a computer, it asks which private repository of
yours to keep your work in, as `<owner>/<name>`, and keeps your answer on that computer.

`/dog:dn` stops dog and each piece's session on that computer, once all that each piece made is on
GitHub, and keeps each piece's worktree there for the next `/dog:up`.

## Walkthrough

At the end, you go on with a piece of your work on your laptop from where it stood on your
desktop the evening before, in its own worktree, with rn going by all you said once. Another
piece got a review that you asked for in its session, and you merged it.

On your desktop, in Claude Code, you type:

```text
/dog:up
```

At its first start on this computer, dog asks where to keep your work:

```text
I keep what you value, what you check before each merge, how your work goes, and where each piece
stands in a private GitHub repository of yours, so that any of your computers picks the work up.
Which repository is it? Name it as <owner>/<name>.
```

You type `lovaizu/double`. Your private repository holds no values yet, so dog asks for them:

```text
rn judges each point of your work by what you value, as you would. What few things do you value in
your work? Your own words, one a line.
```

You type five lines, such as `Judge from the purpose and the desired state` and `Judge by facts,
not guesses`. dog keeps them as you wrote them. Then you tell dog what you check before each merge:

```text
For every piece, before the merge, check that each amount prints with its currency.
```

dog shows you the evaluations for every piece as it would keep them, and keeps them once you
agree. You give it two pieces of work:

```text
Start lovaizu/shop#12 and lovaizu/shop#15.
```

dog readies a worktree and a session for each, and starts rn in each with the issue and all you
said once:

```text
#12 runs in 12-invoice-csv in herdr, and #15 in 15-foreign-currency. Talk with rn in each.
```

You open each in herdr and talk with rn there yourself. You tell neither your values nor your
check, as rn in each already has them. In the afternoon, CI fails on the pull request of #15.
dog's CI agent finds the cause in CI's records and mends it in a pull request of its own into
#15's branch, an evaluator meets the mend, and dog merges it. Session #15 hears of it, and rn
there takes it in.

Before you merge #12, you ask in its session:

```text
Have dog review the pull request.
```

rn asks dog's session, and the review comes back to the session of #12 as it came:

```text
dog's review of #12: an amount in a foreign currency prints without its currency, which your check
for every piece asks for.
```

You and rn mend it, and you merge #12. dog stops its session and removes its worktree and branch.
Session #15 hears from dog that main moved, and rn there takes in what #12 brought to main, asking
you how to settle a conflict where one comes.

That evening, rn still makes #15. You type in dog's conversation:

```text
/dog:dn
```

dog stops rn in #15's session, waits until all that the piece made is on GitHub, and ends the
session, keeping its worktree on the desktop:

```text
Stopped. #15 runs on no computer: a foreign amount prints beside the amount in yen; the totals come
next. /dog:up on any of your computers picks it up.
```

The next morning, on your laptop, where you installed dog, you type `/dog:up`. dog asks for your
private repository once more, as it's its first start there, and you type `lovaizu/double` again.
dog brings #15 back without asking, in a new worktree on the laptop from all that the desktop
pushed:

```text
#15 goes on in 15-foreign-currency in herdr, from where it stood: the totals come next.
```

You open it, and rn goes on with #15 by your values and your check, and you tell it nothing of
them again.

## How it works

dog gives each piece of your work a worktree and a session of its own, starts rn there with all
you said once, and keeps where each piece stands in your private GitHub repository.

### "Does what you say once reach every piece?"

Yes. dog keeps your values, and what you check and how your work goes for every piece, in
`knowledge.json` of your private repository, and what you check and how the work goes for one
piece in that piece's own record. What you said of one piece holds for it over what you said of
every piece. To change any of it, tell dog in its conversation. dog shows you the whole list as it
would keep it, and keeps it once you agree. rn in each piece gets it at its next start, and again
each time that Claude Code compacts or clears the session's context, so that a long run keeps it.

### "Can the pieces run with another model, or a plugin from a folder?"

Yes. Each piece's session starts with the launch options that you started dog's own conversation
with, so to give every piece an option of Claude Code's, start dog's conversation with it:

```console
claude --model opus --plugin-dir ~/work/ccpm/plugins/rn
```

To give one piece an option of its own, or every piece one that dog's conversation runs without,
tell dog, such as `Run lovaizu/shop#12 with --effort high`. dog keeps it with how your work goes,
and it holds over the option that dog's conversation started with. A session that already runs takes
a changed option at its next start, such as after `/dog:dn` and `/dog:up`.

### "Do you still talk with each piece yourself?"

Yes. dog types into a piece's session only rn's start, with all you said once, and rn's stop.
Each point of a piece is between you and rn there, and only you mark a pull request ready or merge
it.

### "Does the work go on from another computer, or offline?"

Yes. dog commits each change to your private repository at once and pushes it, and pushes a change
made offline with the first push that the network lets through. `/dog:dn` ends each session only
once a push holds all that its worktree holds, then records that the piece runs on no computer,
with how far it got, and keeps the worktree on that computer. `/dog:up` on any computer brings back
each such piece with rn going on in it: in the worktree that it kept there, brought up to all the
piece pushed since, or else in a new worktree from all it pushed. A piece runs on one computer at a
time, so that two sessions never make it at once.

### "Does a piece's worktree work from its first commit?"

Yes, as far as the repository's own developer documents say how to set it up. Each time dog
readies a piece's worktree, new or kept, it runs there the setup that those documents give, such
as the installation in the repository's README, before rn starts, so that the tools and git hooks
that a commit or a push needs are there, even on a computer made anew. dog keeps no setup of its
own for any repository. What the setup lacks that dog can give the computer, such as a system
library, dog gives it. Where something stays missing, rn in the piece's session hears what, and
settles it with you.

### "How do you get a review before you merge?"

Ask in the piece's session. rn there asks dog's session, and dog has an evaluator, which didn't make
the pull request, meet it whole by your values, by what you check for every piece and for that
piece, and by how your work goes. The review comes back to the piece's session as it came, and you
weigh it there with rn. Where dog's conversation doesn't run, rn answers that `/dog:up` starts it.

### "Do you still explain each CI failure to an agent?"

No. While dog's conversation runs, a script with no model looks at the pull requests of the pieces
on that computer as often as GitHub's rate limit allows, up to every few minutes. On a new failure,
dog's CI agent finds the cause in CI's own records and mends it in a pull request of its own into
the failing branch. Once CI passes on the mend, an evaluator meets it whole, dog merges it, and the
piece's session hears of it. You're asked nothing for a mend.

### "Could a mend undo what the work meant, or hide what failed?"

No. The CI agent mends only a failure whose cause CI's records show, and leaves alone one that the
pull request's plan expects, as rn's records on its branch say. It reports a cause that the records
don't show to the piece's session, with what they do show. The mend reaches the failing branch only
by a merge once an evaluator found no fault in it.

### "Do the other pieces take in what you merged?"

Yes. Once the script that watches the pull requests finds a piece's pull request merged, dog tells
each other piece's session of that repository on that computer that the branch it went into, such
as main, moved. rn there takes it in and settles each conflict with you, as dog writes nothing in a
piece's worktree. A push to that branch other than a piece's merge reaches no piece this way.

### "Does what you say pile up into rules?"

No. Your values are your few, in words you agreed to, and dog keeps no rule for each case you
correct. What holds for every piece changes only when you say that it holds for every piece, never
from how one piece went.

### "What's left on your computer once a piece ends?"

Nothing, once you merge its pull request: dog stops its session and removes its worktree and
branch, even where you merged it while dog didn't run and `/dog:dn` had kept the worktree. Where
someone closes its pull request without a merge, dog asks you which of them to remove, as work that
never reached GitHub can't come back once removed.

### "Could a secret end up in your private repository?"

Not from dog. dog writes your private repository through one script, which refuses a write that
holds a token, a key, or a password.

### "Does it need herdr?"

No. With herdr, each piece's session runs in herdr, where you open it. Without it, each runs as a
background session of Claude Code, named for its repository and branch, such as
`lovaizu/shop 12-invoice-csv`. You open it in Claude Code's agent view, which `claude agents`
shows, or in your terminal by part of its name, such as `claude attach 12-invoice-csv`, and talk
with rn there. dog works the same way with herdr and without it.

## Documentation

- [Changelog](CHANGELOG.md): for you after an update, the changes in each version.
- [Issues](https://github.com/lovaizu/ccpm/issues): where you ask for help or report a fault.

## License

[MIT](LICENSE)
