#!/bin/sh
set -e
. dev/checks/scripts/findings.sh
. dev/checks/scripts/scratch.sh
pyproject=dev/checks/python/pyproject.toml

only=""
if [ "${1-}" = --only ]; then
  case "${2-}" in
    pytest | bun | playwright) only=$2 ;;
    *)
      echo "tests.sh: '${2-}' is no runner for --only. The runners are: pytest bun playwright" >&2
      exit 1
      ;;
  esac
  shift 2
fi

valid_names=""
for tests in dev/*/tests; do
  name=$(basename "$(dirname "$tests")")
  valid_names="${valid_names:+$valid_names }$name"
done
for name in "$@"; do
  case " $valid_names " in
    *" $name "*) ;;
    *)
      echo "tests.sh: '$name' is no plugin. The names are: $valid_names" >&2
      exit 1
      ;;
  esac
done
[ $# -gt 0 ] || set -- $valid_names

folders=""
covered_plugins=""
spot=""
for name in "$@"; do
  case "$name" in
    spot) spot=1 ;;
    checks) folders="$folders dev/checks/tests" ;;
    *)
      folders="$folders dev/$name/tests"
      covered_plugins="$covered_plugins $name"
      ;;
  esac
done

case "$only" in
  pytest) spot="" ;;
  bun | playwright)
    folders=""
    covered_plugins=""
    ;;
esac
if [ -z "$folders$spot" ]; then
  echo "tests.sh: no test runs, as none of these has tests of $only: $*"
fi

for folder in $folders; do
  COVERAGE_FILE="$scratch/.coverage" coverage run --rcfile="$pyproject" -m pytest -c "$pyproject" \
    --rootdir . -q -n auto -p no:cacheprovider "$folder"
done
if [ -n "$folders" ]; then
  COVERAGE_FILE="$scratch/.coverage" coverage combine --rcfile="$pyproject" -q
fi
for name in $covered_plugins; do
  COVERAGE_FILE="$scratch/.coverage" held tests coverage report --rcfile="$pyproject" \
    --include="plugins/$name/*"
done

if [ -n "$spot" ] && [ "$only" != playwright ]; then
  SPOT_COVERAGE="$scratch/spot" bun run --cwd dev/spot --silent test
  held tests bun dev/spot/tests/coverage/report.ts "$scratch/spot"
fi

if [ -n "$spot" ] && [ "$only" != bun ]; then
  export SPOT_E2E_RECORDS="${SPOT_E2E_RECORDS:-$scratch/e2e}"
  dev/spot/node_modules/.bin/playwright test -c dev/spot/tests/e2e || :
  bun dev/spot/tests/e2e/report.ts "$SPOT_E2E_RECORDS"
fi
