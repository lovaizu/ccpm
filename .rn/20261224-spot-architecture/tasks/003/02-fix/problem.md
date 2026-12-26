These cases stand in the user's place while spot is rebuilt, and today they fail where spot is whole and pass where it isn't.

They fail where spot is whole: the layout case failed on CI at 900 pixels wide, as CI's fonts are wider and "Close file" ran under the threads' panel, and once on this machine at "at 1280 pixels, no file open", as screens.ts looks once, without waiting, whether "Close file" shows after it turns to Local. The user never uses spot as narrow as 900 pixels, so the case holds the screens at 1280 alone, and all that served 900 goes from the case, its records, and the README. The kept pictures at 900 stay as they are.

They pass where spot is broken, on what the user would lose the most by:
- A restarted server that lost the comment's text and the worker's message still passes the return case, which looks for Doing alone.
- Pressing a paragraph of a rendered Markdown file in Local, the user's first way to comment, can stop opening the comment form with every case green.
- "Clear comments" can do nothing with every case green, and no case shows a thread resolved away in the browser if none does today.
- The layout case finds the headers and cards by their styling classes, and a header that it doesn't find counts as holding. The rebuild renames and moves such things, so the case must find them by what the user meets, such as their role or name, and fail where one isn't there.

The kept pictures leave out "README.md as source with the comment form", so a change to the form's look would show in no comparison. Take it too, on the code of commit 57b841733.

Hold these by the fewest steps in the cases that stand. The rest of what was found, such as more words at the top of each file, more kept in the records, and take.sh's own errors, isn't part of this.
