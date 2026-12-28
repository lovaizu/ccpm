Worktree: /home/agent/.herdr/worktrees/ccpm/344-user-comes-closer-to-purpose
Scratch: /tmp/rn-20261228-user-comes-closer-to-purpose-ced526b665aab6fe/027 (all that you make outside `Worktree` goes in here, and rn removes it)
Task: Enter the ast-grep scan and its rule tests in dev/checks/check.sh, remove check.sh's own comments, remove whatever comment the scan still finds, make ast-grep available wherever check.sh runs, and remove the TODOs that wait for this check from the ARCHITECTURE.md of rn, dog, and spot.
For: 今後もコードにコメントが戻らないようにするため
Rests on: Own files: dev/checks/check.sh, dev/checks/ast-grep/, .github/workflows/, lefthook-repo.yml, the lint rows of the three ARCHITECTURE.md and the TODO comment on this check in rn's.
Rests on: The check goes on in the same change that leaves no comment for it to find, with no script around it that a rule can do.
Rests on: The commands are `ast-grep scan -c dev/checks/ast-grep/sgconfig.yml --no-ignore hidden` and `ast-grep test -c dev/checks/ast-grep/sgconfig.yml --skip-snapshot-tests`. CI runs check.sh in .github/workflows/suites.yml, which has no mise step, so ast-grep has to be installed there; lefthook-repo.yml names the tools of its `mise exec`.
Rests on: A trailing `# ast-grep-ignore` can hide a comment, and a shell script without an extension has to be named in languageGlobs.
Steering: /home/agent/.herdr/worktrees/ccpm/344-user-comes-closer-to-purpose/.rn/20261228-user-comes-closer-to-purpose/steering.json
Kind: code
Round: /home/agent/.herdr/worktrees/ccpm/344-user-comes-closer-to-purpose/.rn/20261228-user-comes-closer-to-purpose/tasks/027/01-content
Best practice: /home/agent/.claude/plugins/cache/ccpm/rn/0.20.0/domain/best-practices/code
Best practice: /home/agent/.claude/plugins/cache/ccpm/rn/0.20.0/domain/best-practices/test-implementation
