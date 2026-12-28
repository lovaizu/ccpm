Worktree: /home/agent/.herdr/worktrees/ccpm/344-user-comes-closer-to-purpose
Scratch: /tmp/rn-20261228-user-comes-closer-to-purpose-ced526b665aab6fe/007 (all that you make outside `Worktree` goes in here, and rn removes it)
Task: Make the ast-grep rules and their tests in dev/checks/ast-grep/ that refuse a comment in ccpm's code, with ast-grep pinned in the repository's mise settings and installed by setup.sh.
For: コードを読む人が、古くなるコメントに惑わされないようにするため
Rests on: Own files: dev/checks/ast-grep/, .config/mise/, setup.sh, whose own comments this task removes. check.sh gets the check only in a later task, once no comment is left.
Rests on: Every lock file for Linux and macOS on x64 and arm64 goes in the same commit.
Steering: /home/agent/.herdr/worktrees/ccpm/344-user-comes-closer-to-purpose/.rn/20261228-user-comes-closer-to-purpose/steering.json
Kind: code
Round: /home/agent/.herdr/worktrees/ccpm/344-user-comes-closer-to-purpose/.rn/20261228-user-comes-closer-to-purpose/tasks/007/01-content
Best practice: /home/agent/.claude/plugins/cache/ccpm/rn/0.20.0/domain/best-practices/code
Best practice: /home/agent/.claude/plugins/cache/ccpm/rn/0.20.0/domain/best-practices/test-implementation
