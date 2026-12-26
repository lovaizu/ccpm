# overnight

overnight is a Claude Code plugin with a command that runs your work while you're away. In Claude
Code, you give the command each piece of work, called a work here. overnight runs up to three works
at once, and resumes each by itself after the usage limit or an error stops it.

![Two rows over one night. Without overnight, a work runs until the usage limit stops it, and once the limit lifts it still waits for you, stopped, till you type "continue" in the morning. With overnight, the work stops at the usage limit the same way, resumes by itself once the limit lifts, and finishes by morning.](images/overview.svg)

overnight is in development: what it does may still change, and no work has yet run through a real
night on this version.

overnight is for you when you hand Claude Code work that runs for hours and leave it running at
night. With it, you find each work done by morning, or recorded as failed with its log. You don't
get up to type "continue" once the limit lifts, or to start the next work.

## Non-goals

- overnight doesn't resume a conversation that you have open in Claude Code: it runs work that it
  starts itself. Afterward, `claude --resume <session_id>` opens the work's conversation. The
  `session_id` is in `state.json`, in the folder that overnight prints when you give it the work.
- overnight doesn't run from a terminal outside Claude Code: start it from Claude Code's bash mode,
  as `! overnight ...`.
- overnight doesn't keep your computer awake: before you leave, set it not to sleep while it's
  plugged in.

## Requirements

- macOS or Linux: `uname` shows it.
- Python 3.9 or later, run as `python3`: `python3 --version` shows it.
- Git: `git --version` shows it.
- [Claude Code](https://code.claude.com/docs/en/setup), logged in: `claude auth status` shows
  `"loggedIn": true`.

## Installation

```console
claude plugin marketplace add lovaizu/ccpm
claude plugin install overnight@ccpm
```

In Claude Code, `! overnight --version` shows overnight's version.

## Walkthrough

At the end, you have two works done and committed: your tests moved to pytest, and type hints added
to your API's code. You typed one command for each before you left. By morning, both have finished,
though the usage limit stopped one of them in the night.

No one has recorded this run: it shows what overnight aims to do.

At 23:00, you give overnight a work in each of two folders, with the tools that Claude may use for
it. Both start right away:

```console
! overnight --dir ~/work/shop \
    --allowed-tools "Read,Edit,Write,Bash(pytest:*),Bash(git add:*),Bash(git commit:*)" \
    "Move the tests in tests/unittest_old/ to pytest, run them until they pass, and commit"
overnight: work 20261128-230012 started in /home/you/work/shop
overnight: state and log in /home/you/.local/state/overnight/20261128-230012/
! overnight --dir ~/work/api \
    --allowed-tools "Read,Edit,Write,Bash(mypy:*),Bash(git add:*),Bash(git commit:*)" \
    "Add type hints to src/, run mypy until it passes, and commit"
overnight: work 20261128-230131 started in /home/you/work/api
overnight: state and log in /home/you/.local/state/overnight/20261128-230131/
```

You close Claude Code and leave. overnight runs the works apart from it, so they go on.

In the morning, each folder holds its work's commit:

```console
$ for dir in shop api; do git -C ~/work/$dir log --oneline -1; done
3f9c2a1 Move the tests in tests/unittest_old to pytest
a72e4d0 Add type hints to src
```

The first work's log shows where the limit stopped the work, and that the work went on by itself:

```console
$ cat ~/.local/state/overnight/20261128-230012/log
23:00 run 1 started
01:12 run 1 stopped: You've hit your limit · resets 4am (Asia/Tokyo). Retry 1 of 14 at 01:17.
01:17 run 2 started
01:17 run 2 stopped: You've hit your limit · resets 4am (Asia/Tokyo). Retry 2 of 14 at 01:27.
01:27 run 3 started
01:27 run 3 stopped: You've hit your limit · resets 4am (Asia/Tokyo). Retry 3 of 14 at 02:27.
02:27 run 4 started
02:27 run 4 stopped: You've hit your limit · resets 4am (Asia/Tokyo). Retry 4 of 14 at 03:27.
03:27 run 5 started
03:27 run 5 stopped: You've hit your limit · resets 4am (Asia/Tokyo). Retry 5 of 14 at 04:27.
04:27 run 6 started
05:31 run 6 done
work 20261128-230012 done after 6 runs
```

## How it works

overnight runs your works in Claude Code without you: each time a run stops short, overnight waits
and asks Claude to go on in the same conversation, and once a work ends, overnight starts the next.

### "At the limit, the work waits until you're back to type 'continue'."

overnight types it for you. It waits minutes after each of the first two stops and an hour after
each later one, so the work goes on within an hour after the limit lifts. Each retry goes on in the
same conversation, so Claude keeps what it has done and read.

### "Does asking again and again while the limit holds do harm?"

No. A request while the limit holds only fails again, and the growing waits keep the requests to a
few.

### "What if the limit lifts late, or an error keeps coming?"

By default, overnight retries for about 12 hours. That outlasts the 5-hour limit, and a weekly limit
that lifts within those hours. Once the retries run out, overnight records the work as failed, and
the work's log shows where each run stopped.

### "Does it stop at night to ask your permission?"

No. The tools that you name for the work run without asking you, as do those that need no
permission, such as reading a file in the work's folder. Claude Code refuses any other tool, so no
question waits for you.

### "When one work ends, does the next start without you?"

Yes. A work that you give overnight while three already run waits its turn in overnight's queue, and
starts once one of them ends, even one that failed.

### "Can several works run at once?"

Yes, three by default. Works in the same folder never run at once, as they would edit the same files
and undo each other's changes.

### "Do several works at once use up the limit sooner?"

Yes, as they share your usage limit. Running several at once gets more works done by morning only if
the night is too short for them, not if the limit holds them back.

### "What if the computer restarts in the night?"

The queue stops and keeps its works. Run `! overnight` with no work given, and each goes on from
where it stood.

## Documentation

- `! overnight --help`, in Claude Code: for you when you give it a work, every option of the
  command, such as the time to start the work.
- [Changelog](CHANGELOG.md): for you after an update, the changes in each version.
- [Issues](https://github.com/lovaizu/ccpm/issues): where you ask for help or report a fault.

## License

[MIT](LICENSE)
