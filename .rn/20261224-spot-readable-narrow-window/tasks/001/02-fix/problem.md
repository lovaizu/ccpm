Hiding the tree doesn't give the open file all of the tree's room, because the lane of threads takes almost half of it. dev/spot/DESIGN.md says that the open file takes the tree's room and that the lane keeps its width.

Seen in Chromium:
- A 900px window: before hiding, the lane is 288px and the file 354px; after hiding, the lane is 403px and the file 496px.
- A 1000px window with the lane dragged to 309px: after hiding, the lane is 415px and the file 584px; the same page after a reload has the lane at 309px and the file at 690px.

The lane of threads is a pane of the panes inside the open file's pane, and each takes its share as the row's width changes. The user hides the tree to give the open file's text the width, so as the tree hides or shows, the lane keeps the width that it shows, whether the user dragged it or not, and the file alone takes or gives up the room. Where the file can't keep its own minimum as the tree comes back, the lane gives way as it does now. How the lane follows a change of the window's own width stays as it is, and the page still keeps as the user's only a width that the user gave.
