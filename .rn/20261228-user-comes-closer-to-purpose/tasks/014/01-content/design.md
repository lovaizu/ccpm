# Design: overnight without comments

Purposes of overnight's code and tests: run a queue of works as the README says (unchanged), let a
maintainer read the intent from names and tests (new), and pass the comment check (new).

Form: every comment and docstring goes, module docstrings too, as the check refuses them; a
module's name is its opening. Only shebangs, `noqa`, and each test's Given, When, Then stay. What
only a comment told goes to:

| Told | Home |
| --- | --- |
| `scripts/` takes the package folder's place on the path | `PACKAGE_PARENT` |
| the runner finds the code by its argument; own session; errors before it takes works | names in `command.py`; a new case for the early error |
| running works count first when a work is added | `_starts_now_as_running_works_precede_it` |
| the default retries outlast a night | a new case: 12 h 15 min in all |
| one runner; the lock frees however its process ends; a signal stops it though a work waits | `_ONE_RUNNER_LOCK`; new cases for SIGKILL and SIGINT |
| why the runner looks again; why each wait | constant names |
| XDG default; whole-file replace; the lock file that is never replaced | names in `record.py`, `queue.py` |
| the Claude Code version that words the missing conversation | the constant's name |
| why the double and the tests' helpers do what they do | names |

Left out, as held elsewhere or needed by no one: why 3 jobs and why `bin/overnight` (README), which
test file supports which (file names), pointers to rules, and restatements of code and tests.
