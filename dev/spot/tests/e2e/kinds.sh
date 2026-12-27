#!/bin/sh
# tidy with a JSON file too, on the pull request of pull-request.sh, so that the cases find each kind
# of file that spot shows in its own way. tidy itself stays as it is, as the recorded works rest on it.
#
#   sh dev/spot/tests/e2e/kinds.sh <folder>
set -e
sh "$(dirname "$0")/pull-request.sh" "$1"
cd "$1"
cat > docs/options.json <<'JSON'
{
  "name": "tidy",
  "tabWidth": 4,
  "trims": ["spaces at the ends of lines", "blank lines at the end of a file"]
}
JSON
git add docs/options.json
git -c user.name=tidy -c user.email=tidy@example.invalid commit -q -m "Keep tidy's options in docs/options.json"
git push -q origin install-with-pipx
