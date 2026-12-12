#!/bin/sh
# Makes tidy, as demo.sh makes it, the branch of a pull request that adds --tabs, so that the video
# shows the pull request's diff: main lacks --tabs, and the branch, checked out, adds it, its files
# as demo.sh writes them. main follows an origin of its own, as in a clone.
#
#   sh dev/spot/video/pull-request.sh <folder>
set -e
[ -n "$1" ] && [ ! -e "$1" ] && [ ! -e "$1.git" ] ||
  { echo "pull-request.sh: give a folder that doesn't exist yet, nor with .git after it" >&2; exit 2; }
sh "$(dirname "$0")/demo.sh" "$1"
git clone -q --bare "$1" "$1.git"
origin="$(cd "$1.git" && pwd)"
cd "$1"

tabs() {
  cat <<'PATCH'
diff --git a/README.md b/README.md
--- a/README.md
+++ b/README.md
@@ -23,3 +23,4 @@ tidy notes.txt
 | Option | What it does |
 | --- | --- |
 | `--check` | Lists the files that tidy would change, and changes none |
+| `--tabs` | Turns the tabs at the start of each line into four spaces |
diff --git a/docs/slides.html b/docs/slides.html
--- a/docs/slides.html
+++ b/docs/slides.html
@@ -23,6 +23,7 @@
       <ul>
         <li>Spaces at the ends of lines</li>
         <li>Blank lines at the end of a file</li>
+        <li>Tabs at the start of lines, with <code>--tabs</code></li>
       </ul>
     </section>
     <section id="3">
diff --git a/src/tidy/cli.py b/src/tidy/cli.py
--- a/src/tidy/cli.py
+++ b/src/tidy/cli.py
@@ -4,6 +4,8 @@ import argparse
 import sys
 from pathlib import Path
 
+TAB_WIDTH = 4
+
 
 def parse_args(argv):
     """Gives the options and the files of the command line."""
@@ -14,12 +16,30 @@ def parse_args(argv):
         action="store_true",
         help="list the files that tidy would change, and change none",
     )
+    parser.add_argument(
+        "--tabs",
+        action="store_true",
+        help="turn the tabs at the start of each line into spaces",
+    )
     return parser.parse_args(argv)
 
 
-def trim_lines(lines):
+def expand_tabs(line):
+    """Gives the line with each tab at its start turned into spaces."""
+    stripped = line.lstrip("\t")
+    tabs = len(line) - len(stripped)
+    return " " * (tabs * TAB_WIDTH) + stripped
+
+
+def trim_lines(lines, tabs):
     """Gives the lines without the spaces at their ends."""
-    return [line.rstrip() for line in lines]
+    trimmed = []
+    for line in lines:
+        line = line.rstrip()
+        if tabs:
+            line = expand_tabs(line)
+        trimmed.append(line)
+    return trimmed
 
 
 def trim_end(lines):
@@ -29,16 +49,16 @@ def trim_end(lines):
     return lines
 
 
-def tidy_text(text):
+def tidy_text(text, tabs=False):
     """Gives the text trimmed, ending with one line break."""
-    lines = trim_end(trim_lines(text.splitlines()))
+    lines = trim_end(trim_lines(text.splitlines(), tabs))
     return "\n".join(lines) + "\n" if lines else ""
 
 
-def tidy_file(path, check):
+def tidy_file(path, check, tabs):
     """Trims the file at `path`, or only tells whether it would, and gives whether it changes."""
     text = open(path).read()
-    tidied = tidy_text(text)
+    tidied = tidy_text(text, tabs)
     if tidied == text:
         return False
     if check:
@@ -51,7 +71,7 @@ def tidy_file(path, check):
 def main(argv=None):
     """Runs tidy on the files of the command line."""
     args = parse_args(sys.argv[1:] if argv is None else argv)
-    changed = [path for path in args.files if tidy_file(path, args.check)]
+    changed = [path for path in args.files if tidy_file(path, args.check, args.tabs)]
     return 1 if args.check and changed else 0
 
 
PATCH
}

tabs | git apply -R
git -c user.name=tidy -c user.email=tidy@example.invalid commit -q --amend -am "tidy trims text files"
git remote add origin "$origin"
git push -q -f origin main
git fetch -q origin
git branch -q --set-upstream-to=origin/main main
git checkout -q -b add-tabs-option
tabs | git apply
git -c user.name=tidy -c user.email=tidy@example.invalid commit -q -am "Add --tabs, which turns the tabs at the start of each line into spaces"
git push -q -u origin add-tabs-option
