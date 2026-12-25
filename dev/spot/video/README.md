# spot's concept movie

[walkthrough.mp4](walkthrough.mp4) makes a reader of spot's README feel what reviewing with spot
is like, pointing at it, talking it through, and seeing it fixed, on spot's dark page on tidy, the
demo project of [demo.sh](demo.sh), checked out on the branch of a pull request by
[pull-request.sh](pull-request.sh).

## Storyboard

Opening, 5 seconds: the first frame names spot, a Claude Code plugin, and says what it does in its
line "Comment on any line. Claude Code takes it from there." Then `/spot:up`, typed in Claude Code,
gives an address, and a press on it opens spot's page, under the headline "One command opens your
review page."

| Headline | Benefit | On screen | Seconds |
| --- | --- | --- | --- |
| Point at the line | No telling which line you mean | `README.md`, which Claude Code wrote, opens from the file tree as it reads. A press on line 7, which doesn't say which Python tidy needs, opens the comment form beside it, and the sent comment shows Doing and Claude Code's first word, which glows. A press on its × closes spot's notice that the comment went. The camera zooms in on line 7, then its thread. | 6 |
| Talk beside it | The talk stays by the line, not in the terminal | Claude Code's choice card comes in line 7's thread and glows. The camera holds on its question and on 3.11 or later, the option it recommends, and a press answers it, after which Claude Code's next word glows in the thread. | 7 |
| Fixed right there | No hunting for whether Claude Code fixed it | Line 7 turns into "tidy needs Python 3.11 or later. Install it with pip:" on the page with no reload, and glows, then Claude Code's word of what it changed glows in the thread. The camera zooms in on line 7 and its thread. | 4 |
| No waiting | Findings go out as you find them, waiting for no answer or turn's end | While line 7's work still shows Doing, a comment on line 60 of `src/tidy/cli.py` shows Doing at once, then its answer and Done, and the page scrolls the answer up for the camera to hold on its first sentence. A comment on line 18 of `README.md` shows Waiting while line 7's row still shows Doing, as it waits for the work on its file, then Doing, its answer, and Done, and the camera holds on its first sentence. A press on its × closes each comment's notice as it shows, so that it covers no answer. | 11 |
| Point at the diff too | You review a pull request's diff the same way, with no wait for a PR review | A press of PR switches the page to the pull request that adds `--tabs`. In `src/tidy/cli.py`'s diff, a press on the added line 7, `TAB_WIDTH = 4`, opens the comment form, and the thread beside it shows Doing, Claude Code's first word, and its answer, each glowing, and the camera holds on the answer's first two sentences. | 9 |
| Point at it as you see it | You review slides and figures by their look | `docs/slides.html` opens as the browser shows it. On its Try it slide, Point picks the command block, and the comment form, which spot opened for lines 31-32, glows. The camera zooms in on the slide and the form. | 6 |
| Read it in your language | You review in the language you read | A press of Translate turns `docs/design.md` from Japanese into English, its command as written, and its heading glows. The camera zooms in on the file's text. | 4 |

Closing message, from 52 to 58 seconds: the two commands that install spot, under its name and
its line "Comment on any line. Claude Code takes it from there."

## Sound

| Plays at | Sound | Comes from | License |
| --- | --- | --- | --- |
| The whole video | A soft bed of air and a low hum, swelling as the beat thickens | [`sounds.py`](sounds.py) | The repository's [MIT License](../../../LICENSE) |
| From the first frame to the last scenes | Small hits and typing ticks on an even beat, joined scene by scene by a low pulse, snaps, metallic pings, a shaker, and toms, so that each scene sounds its own and fuller than the last | [`sounds.py`](sounds.py) | The repository's [MIT License](../../../LICENSE) |
| Each cut, from spot's name on | A whoosh that peaks on the cut, with a low drop, while the beat dips | [`sounds.py`](sounds.py) | The repository's [MIT License](../../../LICENSE) |
| The last two scenes | Hits quickening under a riser | [`sounds.py`](sounds.py) | The repository's [MIT License](../../../LICENSE) |
| The closing message | A heavy impact with a long tail | [`sounds.py`](sounds.py) | The repository's [MIT License](../../../LICENSE) |

## Make it again

From the top of the repository, with Bun, uv, Claude Code 2.1.358 or later, and `ffmpeg` with
libx264 on the `PATH`, the Inter fonts in `/usr/share/fonts/opentype/inter`, where Debian's
`fonts-inter` puts them, and DejaVu Sans Mono in `/usr/share/fonts/truetype/dejavu`, where
Debian's `fonts-dejavu-core` puts it:

1. Make the demo project on its pull request's branch, then get the real work of spot's workers on
   it, as [script.ts](script.ts) sends the comments and replies, and Claude Sonnet's translation of
   its `docs/design.md`, in the parts that spot's page gets it in, with the names that it gives the
   file's things, into [replies.json](replies.json). This step runs Claude Code, which changes the
   demo project and pushes its commits to an origin of its own beside it. After the names of some of
   the script's messages, such as `diff`, or `translation` for the file's, it gets those alone and
   keeps the rest of replies.json:

   ```console
   sh dev/spot/video/pull-request.sh /tmp/tidy-replies
   bun dev/spot/video/replies.ts /tmp/tidy-replies dev/spot/video/replies.json
   ```

2. Record the video on a fresh demo project, which [record.py](record.py) plays the scenes on, with
   the sound design that [sounds.py](sounds.py) makes. The first command downloads Playwright's
   Chromium, with the system libraries it needs. The recording downloads Python 3.13 and the
   packages that it names where uv lacks them, starts spot's server on port 7642, with its socket
   in the system's temporary folder, and keeps about 400 MB of frames in the work folder:

   ```console
   uv run --no-project --with playwright==1.65.3 python -m playwright install --with-deps chromium
   sh dev/spot/video/pull-request.sh /tmp/tidy
   mkdir /tmp/video
   uv run --no-project --python 3.13 --with playwright==1.65.3 --with pillow==12.0.0 \
     --with numpy==2.3.5 python -I dev/spot/video/record.py /tmp/tidy /tmp/video \
     dev/spot/video/walkthrough.mp4
   ```
