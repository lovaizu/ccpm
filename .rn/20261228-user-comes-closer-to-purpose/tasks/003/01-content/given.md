Worktree: /home/agent/.herdr/worktrees/ccpm/344-user-comes-closer-to-purpose
Scratch: /tmp/rn-20261228-user-comes-closer-to-purpose-ced526b665aab6fe/003 (all that you make outside `Worktree` goes in here, and rn removes it)
Task: Give the best practice's form its two new fields in dev/rn/best-practice.schema.json and best-practices/meta, and rewrite best-practices/code in that form, taking in the tests of the code so that best-practices/test-implementation goes.
For: どの成果物も、誰が使い何に困るかから作られ試されるようにする形を、まず一つで確かめるため
Rests on: Own files: dev/rn/best-practice.schema.json, best-practices/meta/, best-practices/code/, best-practices/test-implementation/.
Rests on: The schema takes at_a_loss and trial as optional for now, so that the checks pass on the practices not yet rewritten; the task that tries the new rn whole makes them required.
Rests on: scripts/, their tests and dev/checks/ are other tasks'.
Steering: /home/agent/.herdr/worktrees/ccpm/344-user-comes-closer-to-purpose/.rn/20261228-user-comes-closer-to-purpose/steering.json
Kind: meta
Round: /home/agent/.herdr/worktrees/ccpm/344-user-comes-closer-to-purpose/.rn/20261228-user-comes-closer-to-purpose/tasks/003/01-content
Best practice: /home/agent/.claude/plugins/cache/ccpm/rn/0.20.0/domain/best-practices/meta
