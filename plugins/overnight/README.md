# overnight

overnight is a Claude Code plugin with a command that takes the pieces of work, or works, that you
give it in Claude Code, runs them while you're away, up to three at once, and resumes each by
itself after the usage limit or an error stops it.

![You give overnight your works with ! overnight in Claude Code, and leave for the night. overnight runs them, up to three at once, resumes each work by itself after the usage limit or an error stops it, and starts the next work as each one ends. By morning, you find each work done, or failed with its log, with nothing to type in the night.](images/overview.svg)

overnight is in development: what it does may still change, and no work has yet run through a real
night on this version.

overnight is for you when you hand Claude Code work that runs for hours and leave it running at
night. With it, you find each work that you gave it done by morning, or recorded as failed with
its log, without getting up to type "continue" once the limit lifts or to start the next work.

## Non-goals

- overnight doesn't resume a conversation that you have open in Claude Code: it runs work that it
  starts itself. Give the work to overnight in place of your conversation. In the morning, run
  `claude --resume <session_id>` to open the work's conversation, with the `session_id` from the
  work's `state.json`, which the [Walkthrough](#walkthrough) shows.
- overnight doesn't run from a terminal outside Claude Code: Claude Code puts the command on the
  `PATH` of its own shell only. Start it from Claude Code's bash mode, as `! overnight ...`.
- overnight doesn't keep your computer awake. Before you leave, set the computer not to sleep while
  it's plugged in, such as by **Prevent automatic sleeping on power adapter when the display is
  off** in the Battery settings of a Mac laptop.

## Walkthrough

At the end, you have four works done and committed by morning: your tests moved to pytest, type
hints added to your API's code, your docs updated to the API, and your command-line tool's
dependencies updated. You typed the four commands before you left. Three works ran at once, and
the fourth started at the time that you gave it, though the usage limit stopped two of them in the
night.

This run shows what overnight aims to do, not a night that someone recorded.

At 23:00, before you leave, you give overnight the work in `~/work/shop`, with the tools that
Claude may use for it:

```console
! overnight --dir ~/work/shop \
    --allowed-tools "Read,Edit,Write,Bash(pytest:*),Bash(git add:*),Bash(git commit:*)" \
    "Move the tests in tests/unittest_old/ to pytest, run them until they pass, and commit"
overnight: work 20261128-230012 started in /home/you/work/shop
overnight: state and log in /home/you/.local/state/overnight/20261128-230012/
```

In the next few minutes, you give overnight two more works, in `~/work/api` and `~/work/docs`.
overnight runs up to three works at once, so each starts right away:

```console
! overnight --dir ~/work/api \
    --allowed-tools "Read,Edit,Write,Bash(mypy:*),Bash(git add:*),Bash(git commit:*)" \
    "Add type hints to src/, run mypy until it passes, and commit"
overnight: work 20261128-230131 started in /home/you/work/api
overnight: state and log in /home/you/.local/state/overnight/20261128-230131/
! overnight --dir ~/work/docs \
    --allowed-tools "Read,Edit,Write,Bash(git add:*),Bash(git commit:*)" \
    "Update docs/ to the names that the API uses now, and commit"
overnight: work 20261128-230248 started in /home/you/work/docs
overnight: state and log in /home/you/.local/state/overnight/20261128-230248/
```

You expect the three works to reach the usage limit in the night, so you have the fourth work, in
`~/work/cli`, start at 04:30, once the limit has lifted:

```console
! overnight --dir ~/work/cli --at 04:30 \
    --allowed-tools "Read,Edit,Write,Bash(uv:*),Bash(pytest:*),Bash(git add:*),Bash(git commit:*)" \
    "Update the dependencies in pyproject.toml, run the tests until they pass, and commit"
overnight: work 20261128-230405 waits to start at 04:30 on November 29, to run in /home/you/work/cli
overnight: state and log in /home/you/.local/state/overnight/20261128-230405/
```

You close Claude Code and leave.

In the morning, the last line of each work's log shows that each work ended as done, and each
folder holds the work's commit:

```console
$ tail -n 1 ~/.local/state/overnight/*/log
==> /home/you/.local/state/overnight/20261128-230012/log <==
work 20261128-230012 done after 6 runs

==> /home/you/.local/state/overnight/20261128-230131/log <==
work 20261128-230131 done after 1 run

==> /home/you/.local/state/overnight/20261128-230248/log <==
work 20261128-230248 done after 6 runs

==> /home/you/.local/state/overnight/20261128-230405/log <==
work 20261128-230405 done after 1 run
$ for dir in shop api docs cli; do git -C ~/work/$dir log --oneline -1; done
3f9c2a1 Move the tests in tests/unittest_old to pytest
a72e4d0 Add type hints to src
5be0c3d Update docs to the API's current names
c18f7e2 Update the dependencies in pyproject.toml
```

The first work's log shows where the limit stopped the work, and that the work went on and ended
as done:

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
$ cat ~/.local/state/overnight/20261128-230012/state.json
{
  "status": "done",
  "dir": "/home/you/work/shop",
  "session_id": "8d1e5b7a-2c4f-4e0b-9a63-5f1d2e7c9b40",
  "runs": 6
}
```

The docs work stopped and went on at the same times, as the works that run at once share your
usage limit.

The fourth work's log shows that it started at the time that you gave it, and ended as done:

```console
$ cat ~/.local/state/overnight/20261128-230405/log
04:30 run 1 started
06:12 run 1 done
work 20261128-230405 done after 1 run
```

## How it works

overnight runs your works in Claude Code without you, up to three at once: each time a run stops
short, overnight waits and asks Claude to go on in the same conversation, and once a work is done or
its retries run out, overnight starts the next work.

### "Does the work go on after you close Claude Code?"

Yes. overnight runs the work apart from the Claude Code session that you start it from, so the work
goes on after you close Claude Code.

### "At the limit, the work waits until you're back to type 'continue'."

overnight types it for you. When a run stops, overnight waits, then asks Claude to go on. The first
waits are short, so that a brief error costs the work little time. The later waits are an hour
each, so the work goes on within an hour after the limit lifts.

### "Does it start the work over after a stop?"

No. Each retry goes on in the same conversation, so Claude keeps what it has done and read.

### "Claude Code can end without an error at the limit. How does it know a run stopped short?"

overnight counts a run as done only when Claude Code's result, not only its exit, says no error.
Anything else is a stop that it retries.

### "Does asking again and again while the limit holds do harm?"

No. A request while the limit holds only fails again, and the growing waits keep the requests to a
few.

### "What if the limit lifts late, or an error keeps coming?"

By default, the retries go on through a night after any stop, past the 5-hour limit and a weekly
limit that lifts within the night. Once they run out, overnight records the work as failed. In the
morning, open the folder that overnight printed when the work started, not the folder that the
work ran in: its log shows where each run stopped.

### "Does it stop at night to ask your permission?"

No. Claude uses only the tools that you name for the work. Claude Code refuses any other tool
without asking, so no question waits for you.

### "When one work ends, does the next start without you?"

Yes. A work that you give overnight while it already runs as many works as it
[runs at once](#can-several-works-run-at-once) waits its turn in overnight's queue, and starts once
one of the running works ends, even one that failed. The queue keeps every work that you give it,
runs them in the order that you gave them, and runs no work twice. Works that the night doesn't
reach go on in the morning.

### "What if the computer restarts in the night?"

The queue stops with the computer and keeps its works. To resume it, run `! overnight` with no work
given. A work that was running goes on in its conversation, so Claude keeps what it has done.

### "Can a work wait to start until you've gone to bed?"

Yes. Give it a start time, and it waits in the queue until then, so you can give the night's works
before you go to bed and have a work start once the limit has lifted. A work set to start later
holds back no work after it.

### "Can several works run at once?"

Yes. overnight runs up to three works at once by default, or as many as you set. Works in the same
folder never run at once, as they would edit the same files and undo each other's changes.

### "Do several works at once use up the limit sooner?"

Yes. The works that run at once share your usage limit, so they reach it sooner than one work
would, and each goes on once the limit lifts. Running works at once gives you no more of the limit:
it uses the limit in fewer hours, so you find more works done by morning when the night's hours,
not the limit, hold them back.

## Requirements

- macOS or Linux: `uname` shows it.
- Python 3.9 or later, run as `python3`: `python3 --version` shows it.
- Claude Code, logged in: `claude auth status` shows `"loggedIn": true`.

## Installation

```console
claude plugin marketplace add lovaizu/ccpm
claude plugin install overnight@ccpm
```

In Claude Code, `! overnight --version` shows overnight's version.

## Documentation

- `! overnight --help`, in Claude Code: for you when you start a work, every option of the command
  and what it does.
- [Changelog](CHANGELOG.md): for you after an update, the changes in each version.
- [Issues](https://github.com/lovaizu/ccpm/issues): where you ask for help or report a fault.

## License

[MIT](LICENSE)
