# pair

pair is a Claude Code plugin that stands in your place toward each rn session, judges by the few
things you value, brings you only your own decisions, and handles every piece of your work the way
you told it once. It keeps your values, those ways, and where each piece stands in a private GitHub
repository of yours.

![Without pair, every rn session's questions come to you, and you answer each yourself. With pair, the questions go to pair, which answers them by your values, and only the decisions that are yours come to you.](images/overview.svg)

pair is in development: what it does may still change.

pair is for you when you have [rn](https://github.com/lovaizu/ccpm/blob/main/plugins/rn/README.md) make several things at once in your GitHub
repositories, and you go on with that work across conversations and computers. With it, you give
only the purpose and your own decisions, and you say once what you'd otherwise tell each session
again, such as how to have you try a piece. pair mends without you each CI failure of the open pull
requests in the repositories where your work runs, and a new conversation on any of your computers
picks the work up where it stopped, judging by your values and handling each piece as you said.

## Non-goals

- pair doesn't make a piece of your work itself: rn makes each, with pair as its user. pair makes
  only the mend of a CI failure, apart from the work that fails.
- pair doesn't mark a piece's pull request ready, merge it, or do anything else that can't be
  undone or that others see on its own: it does each only once you say so in pair's conversation.
  A mend of a CI failure is the one exception: pair merges it into the failing pull request's
  branch, never into main, once it has checked it, and asks you nothing.
- pair doesn't mend a CI failure whose cause CI's records don't show: it brings you the failure
  with what the records do show, for you to decide.
- pair doesn't watch CI while no conversation of pair runs: the next `/pair:up` meets each failure
  that stands.
- pair doesn't share your values, or how you said it handles your work, with anyone: your private
  repository holds them for you alone.
- pair doesn't keep a rule for each case that you correct: it judges the case again by your values,
  and changes them only when you say what you value changed. Nor does it turn how it handled one
  piece into how it handles every piece: that changes only when you say so.
- pair doesn't keep a secret, such as a token, a key, or a password: it refuses to write one to
  your private repository.
- pair doesn't run one piece of work on two computers at once. `/pair:dn` stops each piece's
  session, and any of your computers picks the piece up. Where a conversation ends without
  `/pair:dn`, each piece's session goes on running on that computer, and the piece moves to
  another computer only when you say so, and only once it waits on you with all it made pushed.
- pair doesn't run in two conversations on one computer at once: start it in one, and talk with it
  there about all your work.
- pair doesn't read Claude Code's notes of your teaching, nor the lessons that an earlier pair kept
  in `knowledge/` of your private repository. It judges by your values alone. Each note and lesson
  stays where it was until you delete it.

## Requirements

- macOS or Linux: `uname` shows it.
- Claude Code 2.1.346 or later: `claude --version` shows it.
- Python 3.9 or later, run as `python3`: `python3 --version` shows it.
- Git: `git --version` shows it.
- The GitHub command-line tool `gh`, logged in: `gh auth status` shows `Logged in to github.com`.
- A private GitHub repository of yours that holds nothing else, for pair to keep your work in,
  such as one made by `gh repo create double --private`:
  `gh repo view <owner>/<name> --json visibility,viewerPermission` shows `PRIVATE`, and `WRITE`,
  `MAINTAIN`, or `ADMIN`.
- What [rn](https://github.com/lovaizu/ccpm/blob/main/plugins/rn/README.md#requirements) needs, for each repository that you have rn work in.
- Optionally, herdr, for each piece's session to run in herdr, where you can open it:
  `herdr --version` shows it. Without herdr, each runs as a background session of Claude Code.

## Installation

On each of your computers, install pair:

```console
claude plugin marketplace add lovaizu/ccpm
claude plugin install pair@ccpm
```

The install ends with `Successfully installed plugin: pair@ccpm (scope: user) (+ 1 dependency:
rn)`, as it installs rn with pair.

In Claude Code, `/pair:up` starts pair, and it tells you where each piece of your work stands. At
its first start on a computer, it asks you which private repository of yours to keep your work in,
as `<owner>/<name>`, and goes on with your answer. pair keeps the name on that computer, so you
name it once on each computer. To keep your work in another private repository later, tell pair so
in its conversation.

`/pair:dn` stops pair and each piece's session, and keeps how you told pair to handle every piece,
how you told it to handle any one piece otherwise, and where each piece stood. The next
`/pair:up`, in a new conversation on any of your computers, lists the stopped pieces with where each
stood, and starts each again only once you say so.

## Walkthrough

At the end, you go on with two pieces of your work on your laptop, in a new conversation, from
where they stood on your desktop the evening before, judged by the values you gave.

On your desktop, you type:

```text
/pair:up
```

At its first start on this computer, pair asks where to keep your work:

```text
I keep what you value and where each piece of your work stands in a private GitHub repository
of yours, so that any of your computers picks the work up. Which repository is it? Name it as
<owner>/<name>.
```

You type `lovaizu/double`. pair keeps the name on this computer, so it doesn't ask here again, and
goes on. Your private repository holds no values yet, so pair asks for them:

```text
I judge each point of your work by what you value, as you would. What few things do you value in
your work? Your own words, one a line.
```

You type five lines, such as `Judge from the purpose and the desired state` and `Judge by facts, not
guesses`. pair keeps them in your private repository as you wrote them. You give it two pieces of
work:

```text
Start lovaizu/shop#12 and lovaizu/shop#15.
```

pair starts an rn session for each in herdr, in a worktree of its own, and answers each session's
points that the piece's purpose settles, judged by your values. When the session of #15
stops on a point that only you can settle, pair brings it to you at once, in your terms:

```text
#15 waits on you. An invoice in a foreign currency: print the amount in that currency alone, or
beside the amount in yen?

1. Beside the amount in yen (recommended)
   Your accountant files the yen amount, and your customer reads their own.
2. In that currency alone
```

You type `1`, and pair gives it to the session as your word. Later you correct pair, and it judges
that point again by your values and goes on, keeping no new rule. In the afternoon, CI fails on the pull request of #15, and you hear nothing of it:
pair finds the cause in CI's records, mends it in a pull request of its own into #15's branch,
checks the mend once CI passes on it, merges it, and has #15's session take it in. Later, the
session of #12 has used much of its context, and pair starts it anew while it waits, from where it
stood.

That evening, #12 waits for you to try it, and rn still makes #15. You type:

```text
/pair:dn
```

pair stops each session once what it's writing is whole and pushed, and removes its worktree:

```text
Stopped. #12 waits for you to try it. #15 is being made. /pair:up on any of your computers lists
both for you to start again.
```

The next morning, on your laptop, where you installed pair, you open Claude Code and type
`/pair:up`. pair asks for your private repository once more, as it's its first start there, and you
type `lovaizu/double` again. pair reads your private repository, lists the stopped pieces with
where each stood, and starts neither yet:

```text
Stopped, waiting for your word:
- #12 waits for you to try it.
- #15 is being made: a foreign amount prints beside the amount in yen; the totals come next.
Which do I start again?
```

You type `Both`. pair makes each piece's worktree again from what it pushed, and goes on:

```text
Started again. #12 waits for you to try it: run `invoice sample.csv` in its worktree,
12-invoice-csv in herdr. #15 goes on.
```

You try #12 in its worktree, and pair goes on with #15 as it did on your desktop, by the values you
gave there, and you tell it nothing of #15 again.

## How it works

pair talks with each rn session in your place, and writes your values, how you told it to handle
every piece, how you told it to handle any one piece otherwise, and where each piece of your work
stands to your private GitHub repository the moment any of them changes.

### "Does what you told pair outlast the conversation?"

Yes. pair keeps your values in `knowledge.json`, with how it handles every piece beside them, and in
a file of its own for each piece, how pair handles that piece and where it stood, in your private
repository, commits each change at once, and pushes it. On GitHub, the repository's README says what
each file holds. `/pair:up`, in any conversation on any computer of yours, reads them there, handles
each piece by them from its first act on it, and asks you only what they don't show.

To have pair handle every piece one way, tell pair so in its conversation, such as `For every piece,
when I'm to try something, tell me the exact steps`. pair shows you all it would then keep of how it
handles every piece, and keeps it once you agree. From then on, it handles by it each piece under
way and each that starts later. You never say it to a piece again, and no piece keeps the same words
of its own. Change or drop one the same way. Where you tell pair to handle one piece otherwise, that piece's way holds for it alone.

### "Does the work go on from another computer, or offline?"

Yes. On another computer, you install pair and give the same private repository's name when
`/pair:up` asks for it, and you clone nothing yourself: pair clones your private repository into
its own data folder, and lists each piece that runs on no computer with where it stood. pair starts
such a piece again only once you say so, making its worktree from all the piece pushed, in herdr
where you have it. pair's request to try a piece names the folder of its worktree. pair commits a
change made offline on the computer, and pushes it with the first push that the network lets
through. A piece runs on one computer at a time, so two sessions never make it at once. Where you
left a computer without `/pair:dn`, `/pair:up` on another computer lists the pieces that still run
there. Once such a piece waits on you with all it made pushed, tell pair to move it, and pair picks
it up where you are. pair's conversation on the computer that the piece left stops its session
there, or the next one to start there does.

### "Does every session's question come to you?"

No. pair settles each point that the piece's purpose settles, judged by your values, and handles
the piece as you told it to handle every piece, or that piece otherwise, such as leaving to tests
what a test can show. It brings you each other point, such as options that serve the purpose
equally, one at a time, in your terms, with its recommendation. Your answer reaches the session
word for word, as your own.

### "Does a session that waits on you go unseen until you look?"

No. A hook in each session reports to pair the moment a turn ends. pair brings you the session's
point at once while you aren't answering one of its points, and otherwise once you've answered, so
that no report of rn or CI comes between you and pair mid-talk. While pair isn't running, the
sessions go on, and pair hears what each waits on at its next start.

### "Do you still explain each CI failure to an agent?"

No. Every five minutes or so, pair asks GitHub how CI went on each open pull request of the
repositories where your pieces run, whoever opened it, with no model, and looks less often when
GitHub's rate limit runs low, so that enough stays for your other use of GitHub. On a new failure,
pair's CI agent finds the cause in CI's own records and mends it in a pull request of its own into
the failing branch, naming each failed check and the lines that show its cause. Once CI passes on
the mend, a new evaluator reads it whole as you would, pair merges it, and the piece's session
takes it in, so that its next push carries it. You're asked nothing for a mend. The CI agent and
the evaluator each run as a background session of Claude Code's, which you can open in its agent
view, and only their results reach pair, never your talk with it.

### "Could a mend undo what the work meant, or hide what failed?"

No. The CI agent mends only a failure whose cause CI's records show, and only that cause. It leaves
alone a failure that the pull request's plan expects, as rn's records on its branch say, such as
one that waits on another pull request's merge. A cause that the records don't show comes to you
with what they do show, and gets no mend. The mend reaches the failing branch only by the merge
that pair checked.

### "Does a long session lose its place when its context fills?"

No. Once a piece's session has used more than 300,000 tokens of its context, pair starts it anew at
the end of a turn where it waits with no work of its own still running: rn's stop, `/rn:dn`, a
clear of its context, then rn's start, `/rn:up`, so that the session goes on from where rn kept the
piece. With a model whose context holds well over 300,000 tokens, this comes before Claude Code
compacts the context of itself, which can come mid-turn and keeps only a summary of the talk. With
a smaller one, Claude Code compacts it first, and pair never starts it anew. Your talk with pair
and the other pieces go on meanwhile, and you're asked nothing.

### "Does what pair judges by pile up as you use it?"

No. pair judges by your few values alone, and keeps no rule for each case you correct, as a pile of
such rules becomes the trivial many that no one can use. Your values change only when you say what
you value changed, and pair keeps them only in words you agree to. How pair handles every piece
isn't a value, and changes only when you say that a way holds for every piece, never from how pair
handled one piece. A wish for one repository, and each need that the work turns up, becomes an
issue of that repository once you agree, so you lose none.

### "Could a secret end up in your private repository?"

No. pair writes your private repository through one script, which refuses a write that holds a
token, a key, or a password. A hook refuses each write into it by any other way.

### "Does it need herdr?"

No. With herdr, each piece's session runs in herdr, where you can open it. Without it, each runs as
a background session of Claude Code, and pair works with you the same way.

## Documentation

- [Changelog](CHANGELOG.md): for you after an update, the changes in each version.
- [Issues](https://github.com/lovaizu/ccpm/issues): where you ask for help or report a fault.

## License

[MIT](LICENSE)
