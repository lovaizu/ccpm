# dog

dog is a Claude Code plugin that readies a worktree for each piece of your work, such as a GitHub
issue, and starts [rn](https://github.com/lovaizu/ccpm/blob/main/plugins/rn/README.md) there to make
the piece. You tell dog once what holds for all your work, and dog gives it to rn in each piece. In
a private GitHub repository of yours, dog keeps a record of where each piece stands.

![Without dog, you ready each worktree yourself and tell each rn session again what you value, what you check, and how your work goes. With dog, dog readies each worktree with rn started and given all you said once, and you talk with each rn session yourself.](images/overview.svg)

dog is in development: what it does may still change.

dog is for you when you have rn make several things at once in your GitHub repositories, talk each
one through with rn yourself, and go on with that work across conversations and computers. With it,
you say once what you value, what you check before each merge, and how your work goes, and rn goes
by that in every piece. A new conversation on any of your computers picks each piece up where it
stood. dog also fixes CI failures on a piece's pull request without you.

## Non-goals

- dog doesn't answer rn for you: you talk with each piece's rn in the piece's own session.
- dog doesn't mark a piece's pull request ready or merge it: you do. The one thing that dog merges
  is its own fix of a CI failure, which goes into the failing branch, never into main.
- dog doesn't review a piece's pull request unless you ask for it in the piece's session.
- dog doesn't fix every CI failure: it leaves to you each one
  [whose cause CI's records don't show](#could-a-fix-undo-what-the-work-meant-or-hide-what-failed).
- dog doesn't watch CI once its conversation, the one where you typed `/dog:up`, ends. The next
  `/dog:up` finds each failure that still stands.
- dog doesn't watch a pull request that belongs to no piece of yours, neither its CI nor its merge.
- dog doesn't turn your corrections into rules: what holds for every piece changes only when you
  say so.
- dog doesn't run one piece on two computers at once, or carry what git ignores, such as a local
  `.env`, to [another computer](#does-the-work-go-on-from-another-computer-or-offline).

## Requirements

- macOS or Linux: `uname` shows it.
- Claude Code 2.1.346 or later: `claude --version` shows it.
- Python 3.9 or later, run as `python3`: `python3 --version` shows it.
- Git: `git --version` shows it.
- The GitHub command-line tool `gh`, logged in: `gh auth status` shows `Logged in to github.com`.
- A private GitHub repository of yours that holds nothing else, for dog to keep your work in, such
  as one made by `gh repo create double --private`:
  `gh repo view <owner>/<name> --json visibility,viewerPermission` shows `PRIVATE`, and `WRITE`,
  `MAINTAIN`, or `ADMIN`.
- What [rn](https://github.com/lovaizu/ccpm/blob/main/plugins/rn/README.md#requirements) needs, for
  each repository that you have rn work in.
- What the developer documents of each of those repositories need for its setup, such as a tool
  manager that installs its tools. dog runs that setup in each piece's worktree, and installs on
  your computer what the setup lacks, such as a system library, where it can.
- Optionally, [herdr](https://github.com/herdrdev/herdr), a terminal workspace manager for AI coding
  agents, to open each piece's session in it: `herdr --version` shows it. dog opens sessions in
  herdr only if you type `/dog:up` there. Otherwise, each piece runs as a background session of
  Claude Code, which `claude agents` shows.

## Installation

On each of your computers, install dog:

```console
claude plugin marketplace add lovaizu/ccpm
claude plugin install dog@ccpm
```

The install ends with `Successfully installed plugin: dog@ccpm (scope: user) (+ 1 dependency:
rn)`, as it installs rn with dog.

In Claude Code, `/dog:up` starts dog. At its first start on a computer, dog asks which private
repository of yours to keep your work in.

## Walkthrough

At the end, you have merged one piece of your work, after a review that you asked for in its
session. You go on with another on your laptop, in its own worktree, from where it stood on your
desktop the evening before. In both, rn goes by all you said once.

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

You type five lines, such as `Judge from the purpose and the desired state` and
`Judge by facts, not guesses`. dog also asks which model each part of a piece runs on, and
recommends Opus for rn's orchestrator, which judges, and Sonnet for the rest, to spend less of your
usage. You agree, and tell dog what you check before each merge:

```text
For every piece, before the merge, check that each amount prints with its currency.
```

dog shows you the whole list of what you check for every piece, as it would save it, and saves it
once you agree. You give dog two pieces of work:

```text
Start lovaizu/shop#12 and lovaizu/shop#15.
```

dog readies a worktree and a session for each, and starts rn in each with the issue and all you
said once:

```text
#12 runs in 12-invoice-csv in herdr, and #15 in 15-foreign-currency. Talk with rn in each.
```

You open each in herdr and talk with rn there yourself. You repeat neither your values nor your
check, as rn in each already has them.

In the afternoon, CI fails on the pull request of #15. dog's CI agent finds the cause in CI's
records and fixes it in a pull request of its own into #15's branch. dog's evaluator, which didn't
make the fix, reviews it, and dog merges it. dog sends #15's session a message, and
rn there takes in the fix.

Before you merge #12, you ask in its session:

```text
Have dog review the pull request.
```

rn asks dog, and dog passes the evaluator's review to #12's session unchanged:

```text
dog's review of #12: an amount in a foreign currency prints without its currency, which your check
for every piece asks for.
```

You and rn fix it, and you merge #12. dog stops #12's session, removes its worktree, and deletes its
branch on the desktop and on GitHub. dog also sends #15's session a message that main moved. rn
there takes in what #12 brought to main, and asks you how to settle any conflict.

That evening, rn is still making #15. You type in dog's conversation:

```text
/dog:dn
```

dog stops rn in #15's session, and waits until all that the piece made is on GitHub. Then it ends
the session, and keeps the worktree on the desktop:

```text
Stopped. #15 runs on no computer: a foreign amount prints beside the amount in yen; the totals come
next. /dog:up on any of your computers picks it up.
```

The next morning, on your laptop, where you installed dog, you type `/dog:up`. As this is dog's
first start there, it asks for your private repository, and you type `lovaizu/double` again. Without
asking anything more, dog brings #15 back in a new worktree on the laptop, from all that the desktop
pushed:

```text
#15 goes on in 15-foreign-currency in herdr, from where it stood: the totals come next.
```

You open it, and rn goes on with #15 by your values and your check, without your repeating them.

## How it works

dog gives each piece of your work a worktree and a session of its own, starts rn there with all you
said once, and keeps a record in your private GitHub repository of where each piece stands.

### "Does what you say once reach every piece?"

Yes. dog keeps it in your private repository, and gives it to rn each time a piece's session starts.
dog gives it again when Claude Code compacts or clears the session's context, so that a long run
keeps it. To change any of it, such as a model, tell dog in its conversation. rn in each piece gets
the change the next time dog gives it.

What you say for one piece alone, such as `Run lovaizu/shop#12 with --effort high`, overrides what
you said for every piece, in that piece alone. Each piece's session also takes the launch options
that you started dog's conversation with, such as `--plugin-dir`. A running session takes a changed
option at its next start.

### "Does the work go on from another computer, or offline?"

Yes. `/dog:dn` ends each piece's session once GitHub holds all that its worktree holds, and
`/dog:up` on any of your computers brings the piece back from there. So type `/dog:dn` before you
change computers. While you're offline, dog keeps what you tell it. Once the network is back, dog
sends that to your private repository with the next change.

### "Could a secret end up in your private repository?"

dog refuses to keep there what looks like a token, a key, or a password.

### "Could a fix undo what the work meant, or hide what failed?"

No. dog fixes only a failure whose cause CI's records show, and leaves alone one that the pull
request's plan expects. Where the records don't show the cause, dog changes nothing, and sends the
piece's session what they do show, for you to settle there with rn.

### "What's left once a piece ends?"

Only its pull request on GitHub, which still holds the piece's commits, and dog's record of the
piece in your private repository. A piece ends once someone merges or closes its pull request, or
you tell dog to remove it. dog then stops its session, deletes its branch on your computer and on
GitHub, and removes its worktree, including the files there that git ignores.

dog asks you first only if that would lose an uncommitted change, lose a commit that GitHub doesn't
hold elsewhere, or close an open pull request. To pause a piece instead, leave its pull request open
and tell dog, such as `Set lovaizu/shop#15 aside`.

## Documentation

- [Changelog](CHANGELOG.md): for you after an update, the changes in each version.
- [Product vision](PRODUCT.md): why dog is, and the user stories that it's built for.
- [Architecture strategy](ARCHITECTURE.md): for one who changes dog, the choices that hold for the
  whole of it, and its tests.
- [Issues](https://github.com/lovaizu/ccpm/issues): where you ask for help or report a fault.

## License

[MIT](LICENSE)
