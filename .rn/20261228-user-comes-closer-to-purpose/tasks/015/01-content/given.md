Worktree: /home/agent/.herdr/worktrees/ccpm/344-user-comes-closer-to-purpose
Scratch: /tmp/rn-20261228-user-comes-closer-to-purpose-ced526b665aab6fe/015 (all that you make outside `Worktree` goes in here, and rn removes it)
Task: Remove every comment from the code in dev/checks/ and any other code outside plugins/ and dev/<plugin>/, with behavior unchanged.
For: 検査を直す人が、名前とテストだけで意図を読めるようにするため
Rests on: Not own: dev/checks/check.sh, dev/checks/ast-grep/, setup.sh, .config/, which other tasks write. Comments in YAML and TOML and in files that lovaizu/repofiles puts stay.
Steering: /home/agent/.herdr/worktrees/ccpm/344-user-comes-closer-to-purpose/.rn/20261228-user-comes-closer-to-purpose/steering.json
Kind: code
Round: /home/agent/.herdr/worktrees/ccpm/344-user-comes-closer-to-purpose/.rn/20261228-user-comes-closer-to-purpose/tasks/015/01-content
Best practice: /home/agent/.claude/plugins/cache/ccpm/rn/0.20.0/domain/best-practices/code
Best practice: /home/agent/.claude/plugins/cache/ccpm/rn/0.20.0/domain/best-practices/test-implementation
