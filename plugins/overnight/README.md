# overnight

overnight is a Claude Code plugin with a command that takes the pieces of work, or works, that you
give it in Claude Code, runs them while you're away, up to three at once, and resumes each by
itself after the usage limit or an error stops it.

overnight is in development, at version 0.1.0. What it does may still change, and no work has yet
run through a real night on this version.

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

The first work went on from where the limit stopped it, 27 minutes after the limit lifted. The
docs work stopped and went on at the same times, as the works that run at once share your usage
limit. The API work ended at 00:48, before the works reached the limit.

The fourth work's log shows that it started at the time that you gave it, as only two works ran
then, and ended as done:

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

Yes. overnight runs the work apart from the Claude Code session that you start it from, and
returns at once, so the work goes on after you close Claude Code.

### "At the limit, the work waits until you're back to type 'continue'."

overnight types it for you. It runs the work with `claude -p`, Claude Code's non-interactive
mode. When a run stops, overnight waits, then asks Claude again to go on. overnight waits 5
minutes before the first retry, 10 minutes before the second, and 60 minutes before each retry
after that. With these waits, the work goes on within an hour after the limit lifts, as long as the
limit lifts before the retries run out.

### "Does it start the work over after a stop?"

No. Each retry goes on in the same conversation, by `claude -p --resume <session_id>`, so Claude
keeps what it has done and read.

### "Claude Code can exit with 0 at the limit. How does it know a run stopped short?"

overnight counts a run as done only when Claude Code exits with 0 and its result says no error.
Anything else, the usage limit or any other error, is a stop that it retries.

### "Does asking again and again while the limit holds do harm?"

No. A request while the limit holds only fails again. The growing waits keep the requests to a
few.

### "What if the limit lifts late, or an error keeps coming?"

overnight retries 14 times by default, and those retries wait 12 hours and 15 minutes in all, so
they outlast a night after any stop. The 5-hour limit lifts at most 5 hours after a stop, so the
retries outlast it, and they outlast a weekly limit that lifts within the night. To retry more or
fewer times, give `--retries <count>`.

Once the retries run out, overnight records the work as failed, with `"status": "failed"` in
`state.json`. In the morning, open the folder that overnight printed when the work started, such
as `~/.local/state/overnight/20261128-230012/`, not the folder that the work ran in. The printed
folder holds `state.json` and the work's one `log`, which shows where each run stopped.

### "Does it stop at night to ask your permission?"

No. Claude uses only the tools that `--allowed-tools` names. Claude Code refuses any other tool
without asking, so no question waits for you.

### "When one work ends, does the next start without you?"

Yes. A work that you give overnight while the queue already runs as many works as it
[runs at once](#can-several-works-run-at-once) waits its turn in overnight's queue. overnight keeps
the queue in a file apart from the Claude Code session, so the work still waits after you close
Claude Code. Once one of the running works ends, overnight starts the waiting work, even when the
work that ended failed after its retries ran out. overnight never runs more works at the same time
than the queue runs at once.

### "Can you give it more works than one night's limit lets run?"

Yes. The queue keeps every work that you give overnight, with no limit on their number.
overnight runs the works in the order that you gave them, each in its turn, and runs no work twice.
Works that the night doesn't reach still wait in the queue in the morning. overnight goes on with
them, as many at once as the queue runs, and each retries after a stop as any work does. These
works use the same usage limit as your own work in Claude Code. To see how many works the queue
still holds, run `! overnight` with no work given.

### "What if the computer restarts in the night, and works still wait in the morning?"

When the computer stops, the queue stops too, and its works stay in the queue's file. To resume
the queue, run `! overnight` with no work given, or give overnight a new work. overnight runs the
works still waiting, in the order that you gave them. A work that was running when the queue
stopped goes on in its conversation as a retry, so Claude keeps what it has done, and no work runs
twice.

### "Can a work wait to start until you've gone to bed?"

Yes. Give `--at <HH:MM>`, such as `--at 04:30`, and the work waits in the queue until that time in
the computer's local time, the next time the clock reads it. A time already past today means that
time tomorrow, so `--at 01:00` given at 23:00 starts at 01:00 that night. A work that you give no
`--at` starts as soon as its turn comes. You can give the night's works before you go to bed, and
have a work start once the limit has lifted.

When you give the work, overnight fixes its start time as a date and a time, such as 01:00 on
November 29. Once that time comes, the work can start. overnight starts each waiting work that can
start, in the order that you gave them. A work set to start later holds back no work after it that
can start now. Where no waiting work can start yet, overnight waits until the next waiting work's
start time.

A start time is the earliest time that a work starts, and the work can start later:

- A work whose time comes while the queue already runs as many works as it
  [runs at once](#can-several-works-run-at-once) starts once one of them ends. A work whose time
  comes while a work in its folder runs starts once that work ends.
- A queue that goes on after a stop keeps each work's start time. A work whose time passed during
  the stop starts as soon as the queue goes on, not at that time the next day.

### "Can several works run at once?"

Yes. overnight runs up to three works at once by default. To run another number, give
`--jobs <count>`, such as `! overnight --jobs 1` to run one work at a time. The queue keeps that
number for the works after it, so you give the number once. Each waiting work whose turn and start
time have come starts once fewer works run than that number, in the order that you gave them.

Works in the same folder never run at once, as they would edit the same files and undo each
other's changes. While a work runs in a folder, a waiting work in the same folder waits until the
running work ends. The waiting work holds back no work after it in another folder.

### "Do several works at once use up the limit sooner?"

Yes. The works that run at once share your usage limit, so they reach it sooner than one work
would. The limit stops each of them, and each retries and goes on once the limit lifts, as any work
does. Running works at once gives you no more of the limit, and uses the limit that you have in
fewer hours. When the night's hours, not the limit, hold your works back, you find more of them
done by morning. To use the limit one work at a time, give `--jobs 1`.

## Requirements

- macOS or Linux: `uname` shows it.
- Python 3.9 or later, run as `python3`: `python3 --version` shows it.
- Claude Code, logged in: `claude auth status` shows `"loggedIn": true`.

## Installation

```console
claude plugin marketplace add lovaizu/ccpm
claude plugin install overnight@ccpm
```

In Claude Code, `! overnight --version` shows `overnight 0.1.0`.

## Documentation

- `! overnight --help`, in Claude Code: for you when you start a work, every option of the command,
  whether it's required, and its default.
- [Changelog](CHANGELOG.md): for you after an update, the changes in each version.
- [Issues](https://github.com/lovaizu/ccpm/issues): where you ask for help or report a fault.

## License

[MIT](LICENSE)
