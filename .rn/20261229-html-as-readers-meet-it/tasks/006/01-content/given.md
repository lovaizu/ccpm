Worktree: /home/agent/.herdr/worktrees/ccpm/342-html-as-readers-meet-it
Scratch: /tmp/rn-20261229-html-as-readers-meet-it-a71fa8b86ff56b84/006 (all that you make outside `Worktree` goes in here, and rn removes it)
Task: In the pull request's view of an HTML file, make the header's one control that tells the number of changes and goes to the next one, and the words for the changes that don't show, which lead to Source. Where the change gone to isn't drawn, say in words where it is, by the nearest heading in the source or else by its line. Try it on spot's real page in a browser as its user would.
For: 最初の画面に変更がなくても変更箇所へ移れて、削除や見た目に出ない変更も見落とさないようにするため
Rests on: Its files are dev/spot/src/features/kinds/html/kind.tsx, FileHtml.tsx, words.ts, htmlChanges.ts only to give what says where a change is, their unit tests under dev/spot/tests/unit/, and plugins/spot/dist/, which it builds and commits. It writes features/sheet/kind.ts, features/diff/DiffView.tsx, or routes/index.tsx only where leading to Source takes it.
Rests on: Other tasks write dev/spot/tests/e2e/, dev/spot/tests/unit/e2e/, plugins/spot/README.md, CHANGELOG.md, and dev/spot/DESIGN.md at the same time, so it changes none of them. A later task adds the E2E step that goes to a change and tries the joined whole.
Rests on: The try takes a changed slide deck in a throwaway repository outside this one, with a change on a slide that doesn't show at first, a removed part, and a change in a style, and also a deck that wasn't written for the try.
Steering: /home/agent/.herdr/worktrees/ccpm/342-html-as-readers-meet-it/.rn/20261229-html-as-readers-meet-it/steering.json
Kind: code
Round: /home/agent/.herdr/worktrees/ccpm/342-html-as-readers-meet-it/.rn/20261229-html-as-readers-meet-it/tasks/006/01-content
Best practice: /home/agent/.claude/plugins/cache/ccpm/rn/0.20.0/domain/best-practices/code
Best practice: /home/agent/.claude/plugins/cache/ccpm/rn/0.20.0/domain/best-practices/test-implementation
