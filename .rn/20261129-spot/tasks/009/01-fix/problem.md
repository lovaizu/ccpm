dev/spot/scripts/try.sh asks for the sandbox's name as its argument, though the host's sbx already knows it. The user ran sbx ls on the host, which printed:

  SANDBOX   AGENT   STATUS      PORTS   WORKSPACE                  CREATED
  dummy     shell   ○ stopped           /Users/kiyo/work/dummy     1d
  lovaizu   shell   ● running           /Users/kiyo/work/lovaizu   4d

The script runs from the worktree's root, /Users/kiyo/work/lovaizu/.worktrees/ccpm/feedback-at-place here, which lies under lovaizu's workspace. So the script can find the sandbox itself: the one whose workspace is the current folder or the nearest folder above it, read from sbx ls in a form a script reads safely, such as --format json where sbx gives it, with its field names confirmed as the earlier Round confirmed sandbox_port. Where no sandbox's workspace holds the folder, or two fit equally, it stops before doing anything and names the sandboxes it saw. The usage message and the docs that name the argument change with it.
