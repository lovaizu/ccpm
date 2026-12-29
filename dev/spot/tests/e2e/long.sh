#!/bin/sh
set -e
sh "$(dirname "$0")/../../video/demo.sh" "$1"
cd "$1"
mkdir -p docs

section() {
  printf '\n## %s\n' "$1"
  shift
  for paragraph in "$@"; do printf '\n%s\n' "$paragraph"; done
}

{
  printf '# The tidy guide\n\ntidy trims the spaces at the ends of lines and the blank lines at the end of your text files.\n'
  section "Before you start" \
    "Keep your files under version control, so that you can see what tidy changed." \
    "Run tidy from the folder that holds the files, or give it their paths." \
    "tidy writes each file in place and keeps no copy of its own." \
    "Read the list that --check prints before you let tidy change many files."
  section "A first run" \
    "Give tidy one file and look at the difference that it made." \
    "A file that is already tidy stays as it is, and its time of change stays too." \
    "Give tidy several files at once to trim them in one run." \
    "Your shell expands a pattern such as notes/* before tidy sees it."
  section "In your editor" \
    "Most editors can run a command on the file that you save." \
    "Point that command at tidy and give it the path of the saved file." \
    "Reload the file in the editor where it doesn't notice the change by itself." \
    "Turn off your editor's own trimming, so that only one tool does the job."
  printf '\n## Kinds of file\n\nWhat tidy is worth on each kind of file that people give it:\n\n'
  printf '| Extension | What to know |\n| --- | --- |\n'
  for extension in adoc asm awk bash bat bib c cfg clj cmake conf cpp cs css csv dart diff el erl ex \
    f90 fish go gradle groovy h hs html ini java jl js json jsx kt less lisp log lua m md mk ml nim \
    nix org pas php pl properties proto ps1 py r rb rs rst sass scala scm scss sh sql svg swift \
    tcl tex tf toml ts tsv tsx txt vb vim vue xml yaml zig zsh; do
    printf '| `.%s` | Trailing spaces in .%s files are trimmed |\n' "$extension" "$extension"
  done
  section "Questions people ask" \
    "Does tidy follow links? It trims the file that a link points at." \
    "Does tidy read binary files? Give it text files only." \
    "Can tidy undo a run? Use your version control for that." \
    "Does tidy need the network? It reads and writes local files alone."
  section "When something goes wrong" \
    "tidy stops at a file that it can't read, and says which one." \
    "A file that isn't UTF-8 stops the run before tidy writes it." \
    "Files that tidy trimmed before the stop stay trimmed." \
    "Run tidy again once you've fixed the file that stopped it."
  section "Keeping files tidy" \
    "Run tidy with --check in your pipeline to fail a change that leaves spaces behind." \
    "Add tidy to a pre-commit hook to trim files before they're committed." \
    "Tell the people you work with which files you expect to be tidy." \
    "Keep the list of files short enough that a run takes a moment."
} >docs/guide.md

git add docs/guide.md
git -c user.name=tidy -c user.email=tidy@example.invalid commit -q -m "Add the tidy guide"
