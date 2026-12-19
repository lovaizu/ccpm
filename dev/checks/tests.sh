#!/bin/sh
# The tests, which take minutes, so CI runs only those of the plugins that a push reaches and all of
# them each night, and the hook before each push only those of what a branch changed. Each name
# given runs that plugin's tests, `checks` the tests of the checks alone, and no name runs them all.
set -e
. dev/checks/scripts/findings.sh
. dev/checks/scripts/scratch.sh
python=dev/checks/python/pyproject.toml

# The names that it takes are the folders dev/<name>/tests that the repository holds, so that a
# plugin that joins needs no edit here. A name that none holds ends the run before any test runs,
# so that a mistyped name never passes as a run of nothing, and an empty name is none of them.
valid=""
for tests in dev/*/tests; do
  valid="${valid:+$valid }$(basename "$(dirname "$tests")")"
done
for name in "$@"; do
  case " $valid " in
    *" $name "*) ;;
    *)
      echo "tests.sh: '$name' is no plugin. The names are: $valid" >&2
      exit 1
      ;;
  esac
done
[ $# -gt 0 ] || set -- $valid

# spot's tests are bun's and Playwright's, and the checks' belong to no plugin, so only the other
# plugins have a coverage report, as pyproject.toml has coverage count the code under plugins.
folders=""
plugins=""
spot=""
for name in "$@"; do
  case "$name" in
    spot) spot=1 ;;
    checks) folders="$folders dev/checks/tests" ;;
    *)
      folders="$folders dev/$name/tests"
      plugins="$plugins $name"
      ;;
  esac
done

# A behavior that no test checks can break unseen, so the tests run every line and branch of what
# pyproject.toml has coverage count, which each plugin's report holds to the bar of pyproject.toml
# alone, so that a plugin's tests alone pass it. Each folder has a pytest of its own, as overnight's
# tests import `conftest` by that name, which in one pytest with rn's or pair's would be theirs, and
# coverage combine merges the data of them all. Where only spot is named, no pytest has data to
# report.
for folder in $folders; do
  COVERAGE_FILE="$scratch/.coverage" coverage run --rcfile="$python" -m pytest -c "$python" \
    --rootdir . -q -n auto -p no:cacheprovider "$folder"
done
if [ -n "$folders" ]; then
  COVERAGE_FILE="$scratch/.coverage" coverage combine --rcfile="$python" -q
fi
for name in $plugins; do
  COVERAGE_FILE="$scratch/.coverage" held tests coverage report --rcfile="$python" \
    --include="plugins/$name/*"
done

if [ -n "$spot" ]; then
  # spot's unit tests run every line and branch of spot's code, as dev/spot/tests/README.md says.
  SPOT_COVERAGE="$scratch/spot" bun run --cwd dev/spot --silent test
  held tests bun dev/spot/tests/coverage/report.ts "$scratch/spot"

  # The report of spot's E2E test decides whether its cases held, as dev/spot/tests/e2e/README.md
  # says, so it runs whether or not Playwright passed, to say which Then failed and where its record
  # shows it. CI names a folder of its own, so that it keeps the records of a run that failed.
  export SPOT_E2E_RECORDS="${SPOT_E2E_RECORDS:-$scratch/e2e}"
  dev/spot/node_modules/.bin/playwright test -c dev/spot/tests/e2e || :
  bun dev/spot/tests/e2e/report.ts "$SPOT_E2E_RECORDS"
fi
