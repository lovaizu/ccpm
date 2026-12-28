#!/bin/sh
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
