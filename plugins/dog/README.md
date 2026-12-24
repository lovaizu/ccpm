# dog

dog is a Claude Code plugin that readies a worktree for each piece of your work, such as a GitHub
issue, and starts [rn](https://github.com/lovaizu/ccpm/blob/main/plugins/rn/README.md) there to
make the piece. dog gives rn all that you said once, and keeps where each piece stands in a private
GitHub repository of yours.

![Without dog, you ready each worktree yourself and tell each rn session again what you value, what you check, and how your work goes. With dog, dog readies each worktree with rn started and given all you said once, and you talk with each rn session yourself.](images/overview.svg)

dog is in development: what it does may still change.

dog is for you when you have rn make several things at once in your GitHub repositories, talk
each one through with rn yourself, and go on with that work across conversations and computers.
With it, you say once what you value, what you check before each merge, and how your work goes.
Every piece goes by it without your saying it to that piece again. A new conversation on any of
your computers picks each piece up where it stood. dog also fixes CI failures on a piece's pull
request without you.

## Non-goals

- dog doesn't answer rn for you: you talk with each piece's rn in the piece's own session, and dog
  takes no part in that talk.
- dog doesn't make a piece of your work: rn makes each. dog makes only the fix of a CI failure, in
  a pull request of its own.
- dog doesn't mark a piece's pull request ready or merge it: you do. The one thing that dog merges
  is [its fix of a CI failure](#do-you-still-explain-each-ci-failure-to-an-agent), which goes into
  the failing branch, never into main.
- dog doesn't review a piece's pull request unless
  [you ask for a review](#how-do-you-get-a-review-before-you-merge) in the piece's session. Nor does
  it weigh the review for you: you weigh it there with rn.
- dog doesn't fix every CI failure: it leaves to you each one
  [whose cause CI's records don't show](#could-a-fix-undo-what-the-work-meant-or-hide-what-failed).
- dog doesn't watch CI once its conversation, the one where you typed `/dog:up`, ends. The next
  `/dog:up` finds each failure that still stands on the pull request of a piece that it brings back.
- dog doesn't watch a pull request that belongs to no piece of yours.
- dog doesn't tell a running session that you changed what you said once:
  [rn there gets the change later](#does-what-you-say-once-reach-every-piece), at its next start or
  when Claude Code compacts or clears the session's context.
- dog doesn't turn your corrections into rules:
  [what holds for every piece changes only when you say so](#does-what-you-say-pile-up-into-rules).
- dog doesn't keep a secret, such as a token, a key, or a password:
  [it refuses to write one](#could-a-secret-end-up-in-your-private-repository) to your private
  repository.
- dog doesn't keep a piece's branch once its pull request is closed, even without a merge. For a
  piece that you want to go on with later, leave the pull request open and
  [set the piece aside](#can-one-piece-rest-while-the-others-go-on).
- dog doesn't run one piece on two computers at once: a piece moves to another computer only once
  `/dog:dn`, or your setting the piece aside, has left all it made on GitHub.
- dog doesn't carry a worktree from one computer to another: the other computer starts the piece in
  a new worktree from all it pushed. What git ignores, such as a local `.env`, stays where you left
  it.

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
- Optionally, [herdr](https://github.com/herdrdev/herdr), a terminal workspace manager for AI coding
  agents, to [open each piece's session in it](#does-it-need-herdr): `herdr --version` shows it.

## Installation

On each of your computers, install dog:

```console
claude plugin marketplace add lovaizu/ccpm
claude plugin install dog@ccpm
```

The install ends with `Successfully installed plugin: dog@ccpm (scope: user) (+ 1 dependency:
rn)`, as it installs rn with dog.

In Claude Code, `/dog:up` starts dog, which tells you where each piece of your work stands and where
to talk with each. At its first start on a computer, dog asks which private repository of yours to
keep your work in, as `<owner>/<name>`, and keeps your answer on that computer.

`/dog:dn` stops dog and each piece's session on that computer, once all that each piece made is on
GitHub. It keeps each piece's worktree there for the next `/dog:up`. To stop one piece alone,
[set it aside](#can-one-piece-rest-while-the-others-go-on).

## Walkthrough

At the end, you have merged one piece of your work, after a review that you asked for in its
session. You go on with another on your laptop, in its own worktree, from where it stood on your
desktop the evening before. rn goes by all you said once in both.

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
`Judge by facts, not guesses`. dog keeps them as you wrote them. Your private repository holds no
model for any part yet, so dog asks which each runs on:

```text
This is how I'd keep which model each part runs on, for every piece:

- rn's orchestrator runs on opus, as it judges each piece.
- Every other role of rn and dog runs on sonnet, to spend less of your usage.

Keep these, or change which?
```

You type `Keep them`. Then you tell dog what you check before each merge:

```text
For every piece, before the merge, check that each amount prints with its currency.
```

dog shows you the whole list of what you check for every piece as it would keep it, and keeps it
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
make the fix, reviews it, and dog merges it. #15's session gets a message from dog, and rn there
takes the fix in.

Before you merge #12, you ask in its session:

```text
Have dog review the pull request.
```

rn asks dog's session, and dog hands the evaluator's review to #12's session as it came:

```text
dog's review of #12: an amount in a foreign currency prints without its currency, which your check
for every piece asks for.
```

You and rn fix it, and you merge #12. dog stops #12's session and removes its worktree and its
branch, both the one on the desktop and the one on GitHub. #15's session gets a message from dog
that main moved. rn there takes in what #12 brought to main, and asks you how to settle a conflict
where one comes.

That evening, rn still makes #15. You type in dog's conversation:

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
first start there, it asks for your private repository once more, and you type `lovaizu/double`
again. dog brings #15 back without asking, in a new worktree on the laptop from all that the
desktop pushed:

```text
#15 goes on in 15-foreign-currency in herdr, from where it stood: the totals come next.
```

You open it, and rn goes on with #15 by your values and your check, without your repeating them.

## How it works

dog gives each piece of your work a worktree and a session of its own, starts rn there with all
you said once, and keeps where each piece stands in your private GitHub repository.

### "Does what you say once reach every piece?"

Yes. dog keeps your values, and what you check and how your work goes for every piece, in your
private repository. It also keeps there what you check and how the work goes for one piece alone.
Where the two differ, what you said of the one piece holds for it.

To change any of it, tell dog in its conversation. dog shows you the whole list as it would keep
it, and keeps it once you agree. rn in each piece gets the change at its next start. rn also gets
all of it again each time that you start the session again yourself, unless dog stopped it, and
each time that Claude Code compacts or clears the session's context, so that a long run keeps it.

### "Does what you say pile up into rules?"

No. Your values are your few, in words you agreed to, and dog keeps no rule for each case you
correct. What holds for every piece changes only when you say that it holds for every piece, never
from how one piece went.

### "Do you still talk with each piece yourself?"

Yes. dog types into a piece's session only rn's start, with all you said once, and rn's stop.
Each point of a piece is between you and rn there. What dog has to tell rn, such as that a fix
reached its branch, comes as a message from dog's session, not as your word.

### "Does it need herdr?"

No, dog works the same way with herdr and without it. When you run dog's conversation in herdr,
each piece's session runs in herdr too, where you open it. Otherwise, each runs as a background
session of Claude Code, named for its repository and branch, such as `lovaizu/shop 12-invoice-csv`.
You open it in Claude Code's agent view, which `claude agents` shows, or in your terminal by part of
its name, such as `claude attach 12-invoice-csv`.

### "Which model does each part run on?"

The one you set. Where you've set none for a part, dog asks once as it starts, recommending Opus for
rn's orchestrator, which you talk with in each piece's session and which judges, and Sonnet for
every other role of rn and dog. dog's own roles are two: dog's evaluator, which reviews pull
requests, and the CI agent, which fixes CI failures. rn's parts, among them an evaluator of its own,
are in
[rn's list](https://github.com/lovaizu/ccpm/blob/main/plugins/rn/README.md#can-you-choose-which-model-does-what).
Each piece's session, and each role that rn and dog start for it, runs on the model set for it,
whatever your Claude Code settings say, unless you set `CLAUDE_CODE_SUBAGENT_MODEL_FORCE`, which
forces one model on every role. dog's own conversation stays on the model that you started it with.

To change a model for every piece, tell dog, such as `Run every evaluator on opus`. A piece gets the
change [as it gets all you say once](#does-what-you-say-once-reach-every-piece). Where one piece's
work needs another model, tell
[rn in that piece's session](https://github.com/lovaizu/ccpm/blob/main/plugins/rn/README.md#can-you-choose-which-model-does-what):
it holds for that work alone, and the other pieces keep theirs.

### "Can the pieces take other launch options, such as a plugin from a folder?"

Yes. Each piece's session starts with the launch options that you started dog's own conversation
with, except that the model for rn's orchestrator is
[the one you set](#which-model-does-each-part-run-on). To give every piece an option of Claude
Code's, start dog's conversation with it:

```console
claude --plugin-dir ~/work/ccpm/plugins/rn
```

To give an option to one piece alone, or to every piece but not to dog's conversation, tell dog,
such as `Run lovaizu/shop#12 with --effort high`. dog keeps it with how your work goes, and it holds
over the option that dog's conversation started with. A session that already runs takes a changed
option at its next start, such as after `/dog:dn` and `/dog:up`.

### "Does a piece's worktree work from its first commit?"

Yes, as far as the repository's own developer documents say how to set it up. Each time dog readies
a piece's worktree, new or kept, it runs the setup that those documents give before rn starts, such
as the installation in the repository's README. The tools and git hooks that a commit or a push
needs are then there, even on a computer made anew. dog keeps no setup of its own for any
repository.

Where the setup lacks something that dog can give the computer, such as a system library, dog gives
it. Where something stays missing, rn in the piece's session gets a message from dog that says what,
and settles it with you.

### "Does the work go on from another computer, or offline?"

Yes. dog sends each change to your private repository at once. A change made offline goes the next
time that dog reaches GitHub.

`/dog:dn` ends each session as soon as rn has stopped there and GitHub holds all that its worktree
holds. It then records how far the piece got and that it runs on no computer, and keeps the worktree
on that computer. `/dog:up` on any computer brings back each such piece with rn going on in it,
except one that you [set aside](#can-one-piece-rest-while-the-others-go-on).
Where that computer kept the piece's worktree, dog brings it up to all the piece pushed since.
Otherwise, dog makes a new worktree from all the piece pushed. A piece runs on one computer at a
time, so that two sessions never make it at once.

### "Do you have to tidy your private repository after an update?"

No. After an update of dog, the next `/dog:up` brings your private repository to what the new dog
uses. dog mends what it wrote there itself, and asks you before it removes or rewrites a record of
yours.

### "Can one piece rest while the others go on?"

Yes. Each piece is active from its start, and you make it inactive by telling dog so in its
conversation, in your own words, such as `Set lovaizu/shop#15 aside`. dog stops that piece alone as
`/dog:dn` would, and keeps its worktree and its branch as they are. dog keeps in your private
repository that the piece is inactive, so it rests through each `/dog:up` and `/dog:dn` on any of
your computers. Each `/dog:up` names the inactive pieces, so that you know what you can take up
again.

To go on with it, tell dog so on any of your computers, such as `Take lovaizu/shop#15 up again`. dog
makes the piece active and brings it back from where it stood. Where a piece runs on another
computer, dog names that computer, and you set the piece aside there. A CI failure on an inactive
piece's pull request waits until you take the piece up again.

### "Could a secret end up in your private repository?"

Not from dog. dog refuses to write a token, a key, or a password there.

### "How do you get a review before you merge?"

Ask in the piece's session. rn there asks dog's session, and dog has its evaluator, which didn't
make the pull request, review it whole. The evaluator goes by your values, by what you check for
every piece and for that piece, and by how your work goes. The review comes back to the piece's
session as it came, and you weigh it there with rn. Where dog's conversation doesn't run, rn answers
that `/dog:up` starts it.

### "Do you still explain each CI failure to an agent?"

No, and dog asks you nothing for a fix. While dog's conversation runs, dog looks at the pull
requests of the pieces that run on that computer, which spends no model usage. It looks every few
minutes, or less often where GitHub's rate limit calls for it. On a new failure, dog's CI agent
finds the cause in CI's own records and fixes it in a pull request of its own into the failing
branch. Once CI passes on the fix and the evaluator finds no fault in it, dog merges it and sends a
message to the piece's session.

### "Could a fix undo what the work meant, or hide what failed?"

No. The CI agent fixes only a failure whose cause CI's records show. Where they don't show it, the
CI agent changes nothing, and dog sends the piece's session what they do show, for you to settle
there with rn. The CI agent also leaves alone a failure that the pull request's plan expects.

### "Do the other pieces take in what you merged?"

Yes. Once dog finds a piece's pull request merged, it sends a message to each other piece's session
of that repository on that computer. The message says that the branch the pull request went into,
such as main, moved. rn there takes the change in and settles each conflict with you, as dog writes
nothing in a piece's worktree while rn works there. A push to that branch other than a piece's merge
reaches no piece this way.

### "What's left once a piece ends?"

Only its pull request on GitHub, which still holds the piece's commits, and dog's record of the
piece in your private repository. A piece ends once you or someone else merges or closes its pull
request, or once you tell dog to remove it, such as `Remove lovaizu/shop#15`. dog then stops the
piece's session and removes its worktree, its branch on your computer, and its branch on GitHub. A
fix of a CI failure that hadn't reached the piece's branch yet goes the same way.

dog does all of this without asking you, except in two cases:

- The removal would lose work: a change that nobody committed, or a commit that neither a pull
  request nor another branch on GitHub holds. dog names that work, and removes nothing until you
  confirm the loss. Files that git ignores, such as a local `.env`, don't count as work: they go
  with the worktree without a question.
- You tell dog to remove a piece whose pull request is still open, as the removal closes it.

Where the pull request closed, merged or not, while dog didn't run or while the piece was inactive,
the next `/dog:up` ends the piece. Where the piece ended on another computer, the next `/dog:up` on
each computer that kept its worktree clears it there.

## Documentation

- [Changelog](CHANGELOG.md): for you after an update, the changes in each version.
- [Issues](https://github.com/lovaizu/ccpm/issues): where you ask for help or report a fault.

## License

[MIT](LICENSE)
