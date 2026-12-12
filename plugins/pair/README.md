# pair

pair is a Claude Code plugin that stands in your place toward each rn session, brings you only
your own decisions, and keeps what you teach it and where each piece of your work stands in a
private GitHub repository of yours.

pair is in development, at version 0.1.0, and doesn't run your work yet. This README describes pair
as its design draws it.

pair is for you when you have [rn](https://github.com/lovaizu/ccpm/blob/main/plugins/rn/README.md) make several things at once in your GitHub
repositories, and you go on with that work across conversations and computers. With it, you give
only the purpose and your own decisions, and a new conversation on any of your computers picks the
work up where it stopped, knowing what you taught it.

## Non-goals

- pair doesn't make anything itself: rn makes each piece of your work, with pair as its user.
- pair doesn't mark a pull request ready, merge it, or do anything else that can't be undone or
  that others see on its own: it does each only once you say so in pair's conversation.
- pair doesn't share what you teach it with anyone: your private repository holds it for you alone.
  A lesson that holds for one repository becomes an issue of that repository, for its own review.
- pair doesn't keep a secret, such as a token, a key, or a password: it refuses to write one to
  your private repository.
- pair doesn't run one piece of work on two computers at once. `/pair:dn` stops each piece's
  session, and any of your computers picks the piece up. Where a conversation ends without
  `/pair:dn`, each piece's session goes on running on that computer, and the piece moves to
  another computer only when you say so, and only once it waits on you with all it made pushed.
- pair doesn't run in two conversations on one computer at once: start it in one, and talk with it
  there about all your work.
- pair doesn't move or delete what Claude Code kept of your teaching: it copies what you agree to,
  and leaves the notes where they were.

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

On each of your computers, install pair with your private repository's name, as `<owner>/<name>`:

```console
claude plugin marketplace add lovaizu/ccpm
claude plugin install pair@ccpm --config repository=<owner>/<name>
```

The install ends with `Successfully installed plugin: pair@ccpm (scope: user) (+ 1 dependency:
rn)`, as it installs rn with pair.

To name another private repository later, run `/plugin configure pair@ccpm` in Claude Code.

In Claude Code, `/pair:up` starts pair, and it tells you where each piece of your work stands.
`/pair:dn` stops pair and each piece's session, and keeps each piece where the next `/pair:up`, in
a new conversation on any of your computers, picks it up.

## Walkthrough

At the end, you go on with two pieces of your work on your laptop, in a new conversation, from
where they stood on your desktop the evening before, with each lesson you agreed to.

This run is the one that pair's design draws. No run of this version records it yet.

On your desktop, you have taught Claude Code in earlier conversations, and it kept notes of that.
You type:

```text
/pair:up
```

At its first start, pair brings in what you taught Claude Code before, as one list sorted by whom
each holds for:

```text
Claude Code kept 41 notes of what you taught it. Of them, I'd keep these:

For you, in your private repository:
- Design before building: a change to a flow gets its design agreed first.
- Ask only what the purpose leaves open.
... (31 more)

For lovaizu/shop alone, as an issue of that repository:
- Release notes stay under Unreleased until you release.

I'd leave 7 out, as each says what one finished piece of work did.

Keep these? Type yes, or what to change.
```

You type `yes`. pair keeps each lesson in your private repository, and opens the issue. You give it
two pieces of work:

```text
Start lovaizu/shop#12 and lovaizu/shop#15.
```

pair starts an rn session for each in herdr, in a worktree of its own, and answers each session's points
that your words, your lessons, the issue, or the repository's rules settle. When the session of #15
stops on a point that only you can settle, pair brings it to you at once, in your terms:

```text
#15 waits on you. An invoice in a foreign currency: print the amount in that currency alone, or
beside the amount in yen?

1. Beside the amount in yen (recommended)
   Your accountant files the yen amount, and your customer reads their own.
2. In that currency alone
```

You type `1`, and pair gives it to the session as your word. Later you correct pair, and it
proposes the lesson with its case:

```text
Keep this lesson? "Each amount in yen shows no decimals." From: you corrected the invoice of #15,
which showed ¥1,200.00.
```

You type `yes`. That evening, #12 waits for you to try it, and rn still makes #15. You type:

```text
/pair:dn
```

pair stops each session once what it's writing is whole and pushed, and removes its worktree:

```text
Stopped. #12 waits for you to try it. #15 is being made. /pair:up picks both up on any of your
computers.
```

The next morning, on your laptop, where you installed pair with the same private repository, you
open Claude Code and type `/pair:up`. pair reads your private repository, makes each piece's
worktree again from what it pushed, and goes on:

```text
Picked up. #12 waits for you to try it: run `invoice sample.csv` in its worktree, 12-invoice-csv in
herdr. #15 goes on.
```

You try #12 in its worktree, and pair goes on with #15 by each lesson you agreed to on your
desktop.

## How it works

pair talks with each rn session in your place, and writes what you teach it and where each piece
of your work stands to your private GitHub repository the moment either changes.

### "Does what you teach it outlast the conversation?"

Yes. pair keeps each lesson and each piece's state as a file in your private repository, commits
each change at once, and pushes it. `/pair:up`, in any conversation on any computer of yours, reads
them there, and asks you only what they don't show.

### "Does the work go on from another computer, or offline?"

Yes. On another computer, you install pair and name the same private repository, and you clone
nothing yourself: pair clones your private repository into its own data folder, and makes each
piece's worktree when it picks the piece up, from all the piece pushed, in herdr where you have it.
pair's request to try a piece names the folder of its worktree. pair commits a change made
offline on the computer, and pushes it with the first push that the network lets through. A piece
runs on one computer at a time, so two sessions never make it at once. Where you left a computer
without `/pair:dn`, `/pair:up` on another computer lists the pieces that still run there. Once
such a piece waits on you with all it made pushed, tell pair to move it, and pair picks it up where
you are. pair's conversation on the computer that the piece left stops its session there, or the
next one to start there does.

### "Does every session's question come to you?"

No. pair settles each point that your words, your lessons, the issue, or the repository's rules
already answer, and brings you each other point one at a time, in your terms, with its
recommendation. Your answer reaches the session word for word, as your own.

### "Does a session that waits on you go unseen until you look?"

No. A hook in each session reports to pair the moment a turn ends, and pair brings you the
session's point at once while you talk with it. While pair isn't running, the sessions go on, and
pair hears what each waits on at its next start.

### "Do you teach it again what you taught Claude Code?"

No. At its first start, pair reads Claude Code's notes where Claude Code keeps them, and brings
them in once, as one list that you agree to.

### "Does it keep a lesson in words you didn't mean, or lose one?"

No. pair proposes each lesson when you correct it or voice a wish, with the case that taught it and
why, and keeps it only in words you agree to. A lesson that holds for one repository goes to that
repository as an issue, and each need that the work turns up becomes an issue too, so you lose none.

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
