# `<Product>`'s concept movie

[`<file>`](<file>) makes a reader of `<Product>`'s README feel `<the feel>`, on `<the screen>`.

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - This file is the README of the video's folder, such as `dev/<product>/video/README.md`, beside
>   the video and the files that make it.
> - `<file>`: the video's file, by its path from this README, such as `walkthrough.mp4`.
> - `<the feel>`: what working with the product feels like, as the closing message gathers it, in
>   one phrase.
> - `<the screen>`: where the video shows the product at work, such as the product's dark page on
>   a demo project.

## Storyboard

Opening, `<opening seconds>` seconds: `<name>`, `<what it does>`, then `<command>` opens
`<what it opens>`.

| Headline | Benefit | On screen | Seconds |
| --- | --- | --- | --- |
| `<headline>` | `<benefit>` | `<from trouble to result>` | `<seconds>` |

Closing message, from `<start>` to `<end>` seconds: `<message>`

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<opening seconds>`: how long the opening runs before the first scene, in whole seconds.
> - `<name>`, `<what it does>`: the product's name and the one line that says what it does, as the
>   first frame shows them, the frame that the README shows before anyone plays the video.
> - `<command>`, `<what it opens>`: the command that starts the product, as the video shows it
>   typed, and what it opens, such as the product's page.
> - One row for each scene, in the video's order. The first row is the benefit at the core.
> - `<headline>`: the scene's one-line headline as the video shows it at the bottom of the
>   frame, the benefit in the viewer's words.
> - `<benefit>`: the benefit that the product promises its users which the scene shows, in one
>   phrase, as what its viewer notices.
> - `<from trouble to result>`: in a sentence or two, the moment of trouble that the benefit ends,
>   what the viewer sees happen, the result, the place that the camera zooms in on, and how the
>   screen marks each press and answer, such as a glow.
> - `<seconds>`: how long the scene runs, in whole seconds.
> - `<start>`: the second of the video at which the closing message first shows, the sum of the
>   opening's and the scenes' seconds.
> - `<end>`: the second at which the video ends.
> - `<message>`: the closing message as the video shows it.

## Sound

| Plays at | Sound | Comes from | License |
| --- | --- | --- | --- |
| `<moment>` | `<sound>` | `<source>` | `<license>` |

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - One row for each sound, in the order the video first plays it.
> - `<moment>`: where in the video's flow the sound plays, such as each scene change, between
>   them, the last scenes, or the closing message.
> - `<sound>`: what the sound is, such as a whoosh, ticks, a riser, or an impact with a long tail.
> - `<source>`: the script in this folder that makes the sound, such as [`sounds.py`](sounds.py),
>   or the sound's title, linked to the page it comes from, and who made it.
> - `<license>`: for a sound from a library, its license, linked to the page of its terms, with
>   whether it asks for credit; for a sound that this folder's script makes, the repository's
>   license.

## Make it again

From the top of the repository, with `<tools>` on the `PATH`:

1. `<step>`:

   ```console
   <command>
   ```

> [!NOTE]
> DELETE_TEMPLATE_COMMENT:
> - `<tools>`: each tool that the steps run, such as `ffmpeg`.
> - `<step>`: each step, from capturing the answers of the tools that the product works with to
>   encoding the video, with what it changes on the machine, such as a port that it opens.
> - `<command>`: each command of the step, as the maker copies it.
