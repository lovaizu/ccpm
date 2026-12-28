Worktree: /home/agent/.herdr/worktrees/ccpm/344-user-comes-closer-to-purpose
Scratch: /tmp/rn-20261228-user-comes-closer-to-purpose-ced526b665aab6fe/039 (all that you make outside `Worktree` goes in here, and rn removes it)
Task: Change rn's scripts in plugins/rn/domain/scripts/, with domain/schemas/ and their tests in dev/rn/tests/, so that an evaluator starts once to play and once to test the hypotheses, and a task that makes nothing can start at the evaluator once its needs are met, with older records read as before.
For: 頼んだ人の仕事で、仮説がある時だけ確かめ、部品がそろった一連の操作も試されるようにするため
Rests on: Own files: plugins/rn/domain/scripts/, plugins/rn/domain/schemas/, dev/rn/tests/. Prompts, best practices and documents are other tasks'. No comments in code.
Rests on: Settled with the evaluator's prompt, written at the same time: the first start writes `<round>/play.json` in the form of a new domain/schemas/play.schema.json, with its hypotheses in the array `hypotheses`, empty where it has none; the second writes `<round>/evaluator.json` in the form of evaluator-round.schema.json. Which start it is follows from whether the Round holds play.json. Each start ends its last message with the absolute path of the record it wrote, alone on the last line.
Rests on: Settled with the decomposer's prompt, written at the same time: a user story's role-play is a task of the phase construction with `next` evaluator, the needs of the tasks that make the story's parts, the story in its words, and a kind like any task, `general` where its parts are of several kinds. It has no generator's Round before it.
Steering: /home/agent/.herdr/worktrees/ccpm/344-user-comes-closer-to-purpose/.rn/20261228-user-comes-closer-to-purpose/steering.json
Kind: code
Round: /home/agent/.herdr/worktrees/ccpm/344-user-comes-closer-to-purpose/.rn/20261228-user-comes-closer-to-purpose/tasks/039/01-content
Best practice: /home/agent/.claude/plugins/cache/ccpm/rn/0.20.0/domain/best-practices/code
Best practice: /home/agent/.claude/plugins/cache/ccpm/rn/0.20.0/domain/best-practices/test-implementation
