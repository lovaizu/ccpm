Worktree: /home/agent/.herdr/worktrees/ccpm/342-html-as-readers-meet-it
Scratch: /tmp/rn-20261229-html-as-readers-meet-it-a71fa8b86ff56b84/001 (all that you make outside `Worktree` goes in here, and rn removes it)
Task: In the pull request's view, show a changed HTML file in the frame that the list of all files draws, with its Point, selection, reload, and Translate, a pick's comment carrying the new side and its lines, and the source's diff under Source.
For: プルリクエストの画面を離れずに、変更したHTMLをブラウザーで見るとおりに確かめ、その場でコメントできるようにするため
Rests on: Its files are dev/spot/src/features/sheet/kind.ts, features/diff/DiffView.tsx, routes/index.tsx, features/kinds/html/kind.tsx, their unit tests, and plugins/spot/dist/, which it builds and commits. The other tasks that run beside it write htmlChanges.ts, htmlLines.ts, plugins/spot/server/picker.ts, and plugins/spot/contract/picker.ts, which are not its own, and they don't build dist/.
Rests on: Marking what changed is a later task's: leave it marked TODO(rn@ccpm): where the diff's view is made, so that kind.tsx has one place for it.
Steering: /home/agent/.herdr/worktrees/ccpm/342-html-as-readers-meet-it/.rn/20261229-html-as-readers-meet-it/steering.json
Kind: code
Round: /home/agent/.herdr/worktrees/ccpm/342-html-as-readers-meet-it/.rn/20261229-html-as-readers-meet-it/tasks/001/01-content
Best practice: /home/agent/.claude/plugins/cache/ccpm/rn/0.20.0/domain/best-practices/code
Best practice: /home/agent/.claude/plugins/cache/ccpm/rn/0.20.0/domain/best-practices/test-implementation
