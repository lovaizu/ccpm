Worktree: /home/agent/.herdr/worktrees/ccpm/344-user-comes-closer-to-purpose
Scratch: /tmp/rn-20261228-user-comes-closer-to-purpose-ced526b665aab6fe/009 (all that you make outside `Worktree` goes in here, and rn removes it)
Task: Remove every comment from plugins/spot/server/, hooks/ and contract/, putting what only it told into a name, a type or a test's case, with behavior unchanged.
For: spotのサーバーと連携部分を直す人が、名前とコードだけで読めるようにするため
Rests on: Own files: plugins/spot/server/, hooks/, contract/. Do not write spot's ARCHITECTURE.md: why a state is held, or a second copy stays, is put into its table of states by a later task that reads the comments on main.
Rests on: Directives to a tool and license notices stay. packages/ and dist/ are built, not written by hand.
Steering: /home/agent/.herdr/worktrees/ccpm/344-user-comes-closer-to-purpose/.rn/20261228-user-comes-closer-to-purpose/steering.json
Kind: code
Round: /home/agent/.herdr/worktrees/ccpm/344-user-comes-closer-to-purpose/.rn/20261228-user-comes-closer-to-purpose/tasks/009/01-content
Best practice: /home/agent/.claude/plugins/cache/ccpm/rn/0.20.0/domain/best-practices/code
Best practice: /home/agent/.claude/plugins/cache/ccpm/rn/0.20.0/domain/best-practices/test-implementation
