#!/bin/sh
# Makes tidy, as dev/spot/video/demo.sh makes it, checked out on the branch install-with-pipx of a
# pull request to main, in the folder given, with its remote, origin, a bare repository beside it,
# in the folder's name with .git after it. Neither folder may exist yet. main follows origin's main,
# as the local branch of the pull request's base does in a clone. The branch's one commit, pushed
# to origin, has README.md install tidy with pipx in place of pip, so that its diff holds removed
# and added lines.
#
#   sh dev/spot/tests/e2e/pull-request.sh <folder>
set -e
[ -n "$1" ] && [ ! -e "$1" ] && [ ! -e "$1.git" ] ||
  { echo "pull-request.sh: give a folder that doesn't exist yet, nor with .git after it" >&2; exit 2; }
sh "$(dirname "$0")/../../video/demo.sh" "$1"
git clone -q --bare "$1" "$1.git"
origin="$(cd "$1.git" && pwd)"
cd "$1"
git remote add origin "$origin"
git fetch -q origin
git branch -q --set-upstream-to=origin/main main
git checkout -q -b install-with-pipx
git apply <<'EOF'
--- a/README.md
+++ b/README.md
@@ -4,10 +4,10 @@

 ## Installation

-Install tidy with pip:
+Install tidy with pipx, which keeps it apart from the packages of your projects:

 ```console
-pip install tidy
+pipx install tidy
 ```

 ## Usage
EOF
git -c user.name=tidy -c user.email=tidy@example.invalid commit -q -am "Install tidy with pipx"
git push -q -u origin install-with-pipx
