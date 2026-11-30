The user ran dev/spot/scripts/try.sh in the sandbox's terminal, from the top of the worktree, and it printed only:

  ./dev/spot/scripts/try.sh: 33: sbx: not found

try.sh is meant to run on the host, where sbx is, and the sandbox has no sbx. So where sbx isn't found, try.sh stops before doing anything and says that sbx isn't here and that try.sh runs on the host, from the top of the worktree, with its usage, as its other stops do.
