# spot's concept movie

[walkthrough.mp4](walkthrough.mp4) makes a reader of spot's README feel what reviewing with spot
is like, pointing at the place, talking it through, and seeing it fixed, on spot's dark page on
tidy, the demo project of [demo.sh](demo.sh).

## Storyboard

Opening, 6 seconds: the first frame names spot and says what it does: "Comment on any line. Claude
Code takes it from there." Then `/spot:up`, typed in Claude Code, answers with the address of
spot's page outside a sandbox, and a press on the address opens the page, under the caption "Run it
in Claude Code, then open the address it gives."

| Title | Benefit | On screen | Caption | Seconds |
| --- | --- | --- | --- | --- |
| Point at the exact line | Pointing at the exact place that the feedback is about | tidy's README, which Claude Code wrote, doesn't say which Python tidy needs. `README.md` opens from the file tree, and a press on line 7 opens the comment form beside it. The comment goes, and its thread shows Doing and Claude Code's first word. The camera pushes slowly in on line 7 and its thread. | Press the line your feedback is about, and comment on it right there. | 7 |
| Keep going, no waiting | Sending the next comment without waiting for an answer | While line 7's comment is at work, a comment on line 18 goes at once and shows Waiting, as it waits for the work on its file. A comment on line 60 of `src/tidy/cli.py` shows Doing at once, then its answer and Done. The camera moves from the rows of lines 7 and 18 to line 60's thread, then down from Claude Code's first word over the answer as it arrives, its first sentence, which carries its conclusion, staying in view. | Comment on the next place at once. Each comment shows Waiting, Doing, or Done. | 13 |
| Choose on a card | Answering Claude Code's choices on a card | Claude Code asks which Python line 7 should state. The card in its thread offers 3.11 or later as its recommendation, and the answer goes with a press. The camera pushes slowly in on the question and its recommended option. | When Claude Code asks you to choose, pick an answer on a card in the thread. | 8 |
| See it fixed, right there | Seeing each fix on the page | Claude Code says what it changes, edits `README.md`, and line 7 reads "tidy needs Python 3.11 or later. Install it with pip:" on the page with no reload. The camera pushes slowly in on the reply in the thread, then on line 7. | Claude Code edits the file, and the page shows the change with no reload. | 6 |
| Point at a slide as you see it | Pointing at an element of an HTML file as the browser shows it | `docs/slides.html` opens as the browser shows it. On its Try it slide, Point picks the command block, and the comment form opens for lines 31-32. The camera pushes slowly in on the slide and the form. | Press Point in an HTML file and click what you mean. spot finds its lines. | 7 |
| Allow it from the page | Answering Claude Code's permission requests on a card | Claude Code asks to use Edit on the slide. Allow on the card in the thread lets it, and the slide shows `tidy --check notes.txt`. The camera pushes slowly in on the card, then on the slide and its thread. | When Claude Code asks to edit a file, allow it on a card in the thread. | 6 |
| Read it in your language | Translating a file into the page's language | A press of Translate turns `docs/design.md` from Japanese into English, its command as written. The camera pushes slowly in on the file's text. | Press Translate, and a file in Japanese reads in English, its code as written. | 5 |

Closing message, from 58 seconds: "Point at it. Talk it through. See it fixed." The line under it
names spot, a Claude Code plugin.

## Sound

| Plays with | Title | Author | License |
| --- | --- | --- | --- |
| Typing | [Mechanical Keyboard Typing HD](https://pixabay.com/sound-effects/film-special-effects-mechanical-keyboard-typing-hd-372290/) | VirtualZero | [Pixabay Content License, which asks for no credit](https://pixabay.com/service/license-summary/) |
| A press or a key | [Soft App Button Tap Sound #2](https://pixabay.com/sound-effects/technology-soft-app-button-tap-sound-2-547872/) | Vadim_Makes_Sound | [Pixabay Content License, which asks for no credit](https://pixabay.com/service/license-summary/) |
| A new answer, in the terminal or in a thread, or a card | [New Notification 051](https://pixabay.com/sound-effects/technology-new-notification-051-494246/) | Universfield | [Pixabay Content License, which asks for no credit](https://pixabay.com/service/license-summary/) |
| A file shown changed or translated | [Bright Notification](https://pixabay.com/sound-effects/film-special-effects-bright-notification-352449/) | Universfield | [Pixabay Content License, which asks for no credit](https://pixabay.com/service/license-summary/) |
| spot's name, or a scene's title | [Whoosh Velocity](https://pixabay.com/sound-effects/film-special-effects-whoosh-velocity-383019/) | SoundReality | [Pixabay Content License, which asks for no credit](https://pixabay.com/service/license-summary/) |
| The closing message | [Impact Whoosh](https://pixabay.com/sound-effects/film-special-effects-impact-whoosh-351956/) | KoiRoylers | [Pixabay Content License, which asks for no credit](https://pixabay.com/service/license-summary/) |

## Make it again

From the top of the repository, with Bun, uv, Claude Code 2.1.345 or later, and `ffmpeg` with
libx264 on the `PATH`, and the Inter fonts in `/usr/share/fonts/opentype/inter`, where Debian's
`fonts-inter` puts them:

1. Make the demo project, then get the real work of spot's workers and Haiku's translations on it
   into [replies.json](replies.json), as [script.ts](script.ts) sends the comments and replies.
   This step runs Claude Code, which changes the demo project and pushes its commits to an origin
   of its own:

   ```console
   sh dev/spot/video/demo.sh /tmp/tidy-replies
   bun dev/spot/video/replies.ts /tmp/tidy-replies dev/spot/video/replies.json
   ```

2. Fetch the sounds, which the repository doesn't hold, as their license forbids handing them on
   as files of their own. This step downloads Playwright's Chromium, with the system libraries it
   needs, and opens Pixabay's pages in it:

   ```console
   uv run --no-project --with playwright==1.65.3 python -m playwright install --with-deps chromium
   uv run --no-project --with playwright==1.65.3 python -I dev/spot/video/sounds.py /tmp/sounds
   ```

3. Record the video on a fresh demo project, which [record.py](record.py) plays the scenes on. The
   recording starts spot's server on port 7642, with its socket in the system's temporary folder,
   and keeps about 400 MB of frames in the work folder:

   ```console
   sh dev/spot/video/demo.sh /tmp/tidy
   mkdir /tmp/video
   uv run --no-project --with playwright==1.65.3 --with pillow==12.0.0 python -I \
     dev/spot/video/record.py /tmp/tidy /tmp/sounds /tmp/video dev/spot/video/walkthrough.mp4
   ```
