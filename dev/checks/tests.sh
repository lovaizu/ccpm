#!/bin/sh
# The tests, which take minutes, so CI alone runs all of them, and the hook before each push only
# those of what a branch changed.
set -e
. dev/checks/scripts/findings.sh
. dev/checks/scripts/scratch.sh
python=dev/checks/python/pyproject.toml

# A behavior that no test checks can break unseen, so the tests run every line and branch of what
# pyproject.toml has coverage count. pyproject.toml's testpaths begin at the top of the repository.
COVERAGE_FILE="$scratch/.coverage" coverage run --rcfile="$python" -m pytest -c "$python" \
  --rootdir . -q -n auto -p no:cacheprovider
COVERAGE_FILE="$scratch/.coverage" coverage combine --rcfile="$python" -q
COVERAGE_FILE="$scratch/.coverage" held tests coverage report --rcfile="$python"

# bell's cases: Claude Code's own test kit runs those that the kit can, and bun runs those that need
# what the kit gives no plugin, such as a refused write to the conversation.
sh dev/pair/tests/mod/run.sh
bun test ./dev/pair/tests/hooks

# spot's unit tests run every line and branch of spot's code, as dev/spot/tests/README.md says.
SPOT_COVERAGE="$scratch/spot" bun run --cwd dev/spot --silent test
held tests bun dev/spot/tests/coverage/report.ts "$scratch/spot"

# The report of spot's E2E test decides whether its cases held, as dev/spot/tests/e2e/README.md
# says, so it runs whether or not Playwright passed, to say which Then failed and where its record
# shows it. CI names a folder of its own, so that it keeps the records of a run that failed.
export SPOT_E2E_RECORDS="${SPOT_E2E_RECORDS:-$scratch/e2e}"
dev/spot/node_modules/.bin/playwright test -c dev/spot/tests/e2e || :
bun dev/spot/tests/e2e/report.ts "$SPOT_E2E_RECORDS"
