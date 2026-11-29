A run that the queue's stop cut short isn't counted, so the work's log shows the same run started twice once the queue goes on. The evaluator stopped the runner by SIGKILL during a work's first run, then ran `overnight` with no work given: the work went on by `--resume` in its conversation, as it should, but its log read "run 1 started" twice and ended "done after 1 run". The README says a work that was running when the queue stopped "goes on in its conversation as a retry"; the morning's log is what the user reads to see what happened in the night, and the retries' count and waits follow the run count.

- Starting state: a work's run N has started and been logged, and the queue stops before the run ends (the process is killed, or the computer restarts).
- Action: the queue goes on, by `overnight` with no work given.
- Expected: the stopped run counts as run N, and the work goes on as run N+1, a retry, in its conversation; its log shows each run number started once, and its last line counts the stopped run. Today it starts run N again and leaves it uncounted.

The cause lies in plugins/overnight/scripts/overnight/work.py, `carry`: the state's `runs` is written only after a run ends, so a run cut short leaves it at N-1. A test shows the stopped run counted and the next run logged as the next number.
