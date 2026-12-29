Worktree: /home/agent/.herdr/worktrees/ccpm/342-html-as-readers-meet-it
Scratch: /tmp/rn-20261229-html-as-readers-meet-it-a71fa8b86ff56b84/007 (all that you make outside `Worktree` goes in here, and rn removes it)
Task: Add an E2E case, in Chromium, for a changed HTML file in the pull request's view, covering what works today: the user sees the page and its marks, comments on a marked part, which carries the new side and the right line, and turns to Source.
For: 印の表示、コメントする行、ソースへの切り替えが後の変更で壊れたら、開発する人が気づけるようにするため
Rests on: Its files are under dev/spot/tests/e2e/ and dev/spot/tests/unit/e2e/. It changes nothing under dev/spot/src/ or plugins/spot/ and builds no plugins/spot/dist/, which another task rebuilds and commits while this one runs.
Rests on: The header's control that goes to each change, and its words for the changes that don't show, are made at the same time by another task. A later task adds the step for them to this case, so the case's deck has a change on a slide that doesn't show at first and a change that shows nowhere on the page.
Steering: /home/agent/.herdr/worktrees/ccpm/342-html-as-readers-meet-it/.rn/20261229-html-as-readers-meet-it/steering.json
Kind: test-implementation
Round: /home/agent/.herdr/worktrees/ccpm/342-html-as-readers-meet-it/.rn/20261229-html-as-readers-meet-it/tasks/007/01-content
Best practice: /home/agent/.claude/plugins/cache/ccpm/rn/0.20.0/domain/best-practices/code
Best practice: /home/agent/.claude/plugins/cache/ccpm/rn/0.20.0/domain/best-practices/test-implementation
