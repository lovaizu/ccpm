#!/bin/sh
# The tests take minutes, so callers name the plugins to test: `checks` is the tests of the checks
# alone, and no name runs them all.
set -e
. dev/checks/scripts/findings.sh
. dev/checks/scripts/scratch.sh
python=dev/checks/python/pyproject.toml

# The folders dev/<name>/tests give the names, so that a new plugin needs no edit here. An unknown
# or empty name ends the run before any test runs, so that a mistyped name never passes as a run of
# nothing.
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

# spot's tests are bun's and Playwright's, and the checks' belong to no plugin, so neither has a
# coverage report.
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

# Each folder has a pytest of its own, as overnight's tests import `conftest` by that name, which in
# one pytest with rn's or pair's would be theirs. Each plugin's report is held to the bar alone, so
# that a plugin's tests alone pass it.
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
  SPOT_COVERAGE="$scratch/spot" bun run --cwd dev/spot --silent test
  held tests bun dev/spot/tests/coverage/report.ts "$scratch/spot"

  # The report decides whether the cases held, so it runs whether or not Playwright passed. CI names
  # the records' folder, so that it keeps them from a failed run.
  export SPOT_E2E_RECORDS="${SPOT_E2E_RECORDS:-$scratch/e2e}"
  dev/spot/node_modules/.bin/playwright test -c dev/spot/tests/e2e || :
  bun dev/spot/tests/e2e/report.ts "$SPOT_E2E_RECORDS"
fi
