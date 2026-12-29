Worktree: /home/agent/.herdr/worktrees/ccpm/342-html-as-readers-meet-it
Scratch: /tmp/rn-20261229-html-as-readers-meet-it-a71fa8b86ff56b84/002 (all that you make outside `Worktree` goes in here, and rn removes it)
Task: Make dev/spot/src/features/kinds/html/htmlChanges.ts, which works out from a diff and its two sides the elements of an HTML file to mark and the changes that no element on the new page can show, with unit tests.
For: HTMLのどこが変わったかを、探さずに知ることができるようにするため
Rests on: Its files are htmlChanges.ts (new), htmlLines.ts, only to share its reading of elements by their start tags, and their unit tests. It builds no plugins/spot/dist/ and changes no kind.tsx or FileHtml.tsx, as a later task hands its result on to the frame.
Steering: /home/agent/.herdr/worktrees/ccpm/342-html-as-readers-meet-it/.rn/20261229-html-as-readers-meet-it/steering.json
Kind: code
Round: /home/agent/.herdr/worktrees/ccpm/342-html-as-readers-meet-it/.rn/20261229-html-as-readers-meet-it/tasks/002/01-content
Best practice: /home/agent/.claude/plugins/cache/ccpm/rn/0.20.0/domain/best-practices/code
Best practice: /home/agent/.claude/plugins/cache/ccpm/rn/0.20.0/domain/best-practices/test-implementation
