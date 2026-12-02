"""Fetches the walkthrough video's sound effects from Pixabay into the folder given.

Pixabay's Content License lets the video use them, but not hand them on as files of their own, so
the repository keeps only where they come from. Pixabay's site lets in a browser alone, so a
headless Chromium fetches each page and the sound that it plays.

    uv run --no-project --with playwright==1.65.3 python -I dev/spot/video/sounds.py <folder>
"""

import os
import re
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

# Each sound: the file it's saved as, and its page on Pixabay.
SOUNDS = {
    "typing.mp3": "https://pixabay.com/sound-effects/film-special-effects-typing-on-laptop-keyboard-308455/",
    "click.mp3": "https://pixabay.com/sound-effects/film-special-effects-computer-mouse-click-352734/",
    "pop.mp3": "https://pixabay.com/sound-effects/clean-minimal-pop-467466/",
    "chime.mp3": "https://pixabay.com/sound-effects/film-special-effects-soft-notification-131438/",
    "whoosh.mp3": "https://pixabay.com/sound-effects/film-special-effects-simple-whoosh-382724/",
    "impact.mp3": "https://pixabay.com/sound-effects/film-special-effects-cinematic-impact-hit-352702/",
}
# The address of a page's sound, as the page names it.
AUDIO = re.compile(r"https://cdn\.pixabay\.com/download/audio/[^\"'\s<>]+")
# A browser's own name, as Pixabay's site turns away one that names itself headless.
AGENT = (
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/140.0 Safari/537.36"
)


def main(folder):
    """Saves each sound of SOUNDS in `folder`."""
    folder.mkdir(parents=True, exist_ok=True)
    proxy = os.environ.get("HTTPS_PROXY")
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            proxy={"server": proxy} if proxy else None,
            args=["--disable-blink-features=AutomationControlled"],
        )
        page = browser.new_page(user_agent=AGENT)
        for name, url in SOUNDS.items():
            page.goto(url, wait_until="domcontentloaded")
            page.wait_for_timeout(9000)
            found = AUDIO.search(page.content())
            if found is None:
                sys.exit(f"sounds.py: {url} names no sound; open it in a browser to see why")
            response = page.request.get(found.group(0).replace("&amp;", "&"))
            if not response.ok:
                sys.exit(f"sounds.py: {found.group(0)} answered {response.status}")
            (folder / name).write_bytes(response.body())
            print(f"{name}: {page.title()}")
        browser.close()


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("Usage: python dev/spot/video/sounds.py <folder>")
    main(Path(sys.argv[1]))
