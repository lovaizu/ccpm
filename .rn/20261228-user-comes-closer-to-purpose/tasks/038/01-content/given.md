Worktree: /home/agent/.herdr/worktrees/ccpm/344-user-comes-closer-to-purpose
Scratch: /tmp/rn-20261228-user-comes-closer-to-purpose-ced526b665aab6fe/038 (all that you make outside `Worktree` goes in here, and rn removes it)
Task: Rewrite plugins/rn/domain/evaluator.md, with its agent entry, so that the evaluator plays the use in one start and tests that record's hypotheses at their pinpoints in another, for every kind, with no people.md, trial.md or findings.md.
For: 使う人が困る所を先に仮説にして、疑わしい1か所だけを手早く確かめてもらうため
Rests on: Own files: plugins/rn/domain/evaluator.md and agents/evaluator.md. one-way.md is rewritten by another task at the same time and holds how the third and fourth steps are done, so point to it and don't say them again.
Rests on: Scripts and schemas are another task's, at the same time: the first start's record is `<round>/play.json` in the form of domain/schemas/play.schema.json, with its hypotheses in the array `hypotheses`, empty where it has none, and the second start writes `<round>/evaluator.json` in the form of domain/schemas/evaluator-round.schema.json. The start tells which it is by whether the Round holds play.json. Each start ends its last message with the absolute path of the record it wrote, alone on the last line.
Steering: /home/agent/.herdr/worktrees/ccpm/344-user-comes-closer-to-purpose/.rn/20261228-user-comes-closer-to-purpose/steering.json
Kind: prompt
Round: /home/agent/.herdr/worktrees/ccpm/344-user-comes-closer-to-purpose/.rn/20261228-user-comes-closer-to-purpose/tasks/038/01-content
Best practice: /home/agent/.claude/plugins/cache/ccpm/rn/0.20.0/domain/best-practices/prompt
