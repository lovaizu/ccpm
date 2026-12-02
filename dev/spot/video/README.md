# spot's walkthrough video

[walkthrough.mp4](walkthrough.mp4) shows spot at work on tidy, the walkthrough's demo project, on
the dark page: `/spot:up`, comments on a paragraph, a line of code, and a table's cell, Claude
Code's answers, a fix, and the rest of the page. Claude Code's replies in it are real: `claude -p`
gave each, on the very prompt that spot sends.

## Make it again

From the top of the repository, with Bun, uv, Claude Code, and `ffmpeg` on the `PATH`:

1. Make the demo project, then get Claude Code's replies on it into
   [replies.json](replies.json). This step runs Claude Code and changes the demo project, as
   Claude Code fixes its README:

   ```console
   sh dev/spot/video/demo.sh /tmp/tidy-replies
   bun dev/spot/video/replies.ts /tmp/tidy-replies dev/spot/video/replies.json
   ```

2. Fetch the sounds, which the repository doesn't hold, as their license forbids handing them on
   as files of their own:

   ```console
   uv run --no-project --with playwright==1.65.3 python -I dev/spot/video/sounds.py /tmp/sounds
   ```

3. Record the video on a fresh demo project. The recording starts spot's server on port 7642:

   ```console
   sh dev/spot/video/demo.sh /tmp/tidy
   mkdir /tmp/video
   uv run --no-project --with playwright==1.65.3 python -I dev/spot/video/record.py \
     /tmp/tidy /tmp/sounds /tmp/video dev/spot/video/walkthrough.mp4
   ```

The scenes and their captions lie in [record.py](record.py), the comments and the reply in
[script.ts](script.ts).

## Sounds

The video holds no music: each sound effect plays with what the page does, such as typing, a press,
or a new answer. Every sound comes from Pixabay under the
[Pixabay Content License](https://pixabay.com/service/license-summary/), which asks for no credit:

| Sound                        | Title                                                                                                           | Author          |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------- | --------------- |
| Typing                       | [typing on laptop keyboard](https://pixabay.com/sound-effects/film-special-effects-typing-on-laptop-keyboard-308455/) | sarthakraj_308  |
| A press                      | [Computer Mouse Click](https://pixabay.com/sound-effects/film-special-effects-computer-mouse-click-352734/)        | Universfield    |
| A new answer                 | [Clean Minimal Pop](https://pixabay.com/sound-effects/clean-minimal-pop-467466/)                                  | DRAGON-STUDIO   |
| A file shown again           | [Soft Notification](https://pixabay.com/sound-effects/film-special-effects-soft-notification-131438/)             | Universfield    |
| A scene's start              | [Simple Whoosh](https://pixabay.com/sound-effects/film-special-effects-simple-whoosh-382724/)                     | DRAGON-STUDIO   |
| The closing message          | [Cinematic Impact Hit](https://pixabay.com/sound-effects/film-special-effects-cinematic-impact-hit-352702/)       | Universfield    |
