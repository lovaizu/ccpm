# spot's walkthrough video

[walkthrough.mp4](walkthrough.mp4) shows spot at work on tidy, the walkthrough's demo project.
Claude Code's replies in it are real, given on the very prompt that spot sends, so that the video
shows what a user gets.

## Make it again

From the top of the repository, with Bun, uv, Claude Code, and `ffmpeg` on the `PATH`:

1. Make the demo project, then get Claude Code's replies on it into
   [replies.json](replies.json). This step runs Claude Code:

   ```console
   sh dev/spot/video/demo.sh /tmp/tidy-replies
   bun dev/spot/video/replies.ts /tmp/tidy-replies dev/spot/video/replies.json
   ```

2. Fetch the sounds, which the repository doesn't hold, as their license forbids handing them on
   as files of their own:

   ```console
   uv run --no-project --with playwright==1.65.3 python -I dev/spot/video/sounds.py /tmp/sounds
   ```

3. Record the video on a fresh demo project:

   ```console
   sh dev/spot/video/demo.sh /tmp/tidy
   mkdir /tmp/video
   uv run --no-project --with playwright==1.65.3 --with pillow==12.0.0 python -I \
     dev/spot/video/record.py /tmp/tidy /tmp/sounds /tmp/video dev/spot/video/walkthrough.mp4
   ```

The scenes lie in [record.py](record.py), the comments and the reply in [script.ts](script.ts). The
camera zooms in on the place that each scene is about, so that a viewer on a small screen still
reads it.

## Sounds

Every sound effect of the video comes from Pixabay under the
[Pixabay Content License](https://pixabay.com/service/license-summary/), which asks for no credit:

| Sound               | Title                                                                                                                     | Author            |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| The opening         | [Tech Glitch Whoosh Logo](https://pixabay.com/sound-effects/technology-tech-glitch-whoosh-logo-452337/)                   | Alex_Kizenkov     |
| Typing              | [Mechanical Keyboard Typing HD](https://pixabay.com/sound-effects/film-special-effects-mechanical-keyboard-typing-hd-372290/) | VirtualZero       |
| A press             | [Soft App Button Tap Sound #2](https://pixabay.com/sound-effects/technology-soft-app-button-tap-sound-2-547872/)          | Vadim_Makes_Sound |
| A new answer        | [New Notification 051](https://pixabay.com/sound-effects/technology-new-notification-051-494246/)                         | Universfield      |
| A file shown again  | [Bright Notification](https://pixabay.com/sound-effects/film-special-effects-bright-notification-352449/)                 | Universfield      |
| A scene's start     | [Whoosh Velocity](https://pixabay.com/sound-effects/film-special-effects-whoosh-velocity-383019/)                         | SoundReality      |
| Before the message  | [Sharp Riser](https://pixabay.com/sound-effects/film-special-effects-sharp-riser-327342/)                                 | CreatorsHome      |
| The closing message | [Impact Whoosh](https://pixabay.com/sound-effects/film-special-effects-impact-whoosh-351956/)                             | KoiRoylers        |
