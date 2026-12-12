"""Records spot's concept movie: spot's name, /spot:up in Claude Code's terminal, and spot's page
on the demo project, driven by headless Chromium.

It starts spot's server on the demo project, as demo.sh makes it, and stands in for spot's mod: it
runs the page's scripts, and replays the real work of spot's workers and Haiku's real translations
of replies.json, which replies.ts got from Claude Code. Each work's steps come in their recorded
order, each comment taken only by the work recorded for it on the same place, at the moments the
scenes set, so that each scene fits its seconds. It records each frame that Chromium paints, and
what each scene does: its chapter, where the camera looks, and each sound. Then it films the frames
as the camera moves, lays the chapters and captions over them, and encodes them with the sound
effects of sounds.py into an MP4.

    uv run --no-project --with playwright==1.65.3 --with pillow==12.0.0 python -I \\
        dev/spot/video/record.py <demo project> <sounds folder> <work folder> <video.mp4>
"""

import base64
import http.client
import json
import math
import os
import re
import socket
import subprocess
import sys
import tempfile
import threading
import time
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
PLUGIN = HERE.parent.parent.parent / "plugins" / "spot"
PORT = 7642
# The server takes a token of 22 characters of URL-safe Base64.
TOKEN = "WalkthroughVideo0spot0"
ADDRESS = f"http://127.0.0.1:{PORT}/"
# How often the mod asks the server for the page's commands, in seconds, as hooks/register.ts's
# PULL_MS.
PULL = 0.25
# How long Haiku takes at least to answer, in seconds, as the page takes a result only once it has
# heard that its command went, which a result given at once may beat.
HAIKU = 0.4
# replies.ts names the demo project's folder by this stand-in, which the replay gives its own for.
STAND_IN = "<demo project>"
# The video's size. The page lies above a band of the captions, so that no caption covers it.
WIDTH, HEIGHT, BAND = 1280, 720, 104
VIEWPORT = {"width": WIDTH, "height": HEIGHT - BAND}
# Chromium paints the page at twice its size, so that the camera's zoom keeps the text sharp.
SCALE = 2
FPS = 30
# How far the camera zooms at most, so that a close-up still shows what lies around its subject.
ZOOM = 1.9
# How long the camera takes to move, in seconds.
MOVE = 0.8
# How fast the camera keeps pushing in on where it looks once it gets there, as a share of its zoom
# each second, and for how long at most, in seconds, so that no held view stands still.
DRIFT, DRIFTING = 0.02, 4.0
# How long the cursor takes to glide to where it presses, in seconds, as OVERLAY's transition.
GLIDE = 0.35
# How long a thread takes to scroll to its end as a card comes, in seconds.
SETTLE = 0.6
# How long a scene's title stays over the page, in seconds.
CARD = 1.1
# How long the page waits under a scene's title before the scene acts, in seconds, as the title lies
# at the top of the frame and the scene's first move only brings the camera to its place.
LEAD = 0.5
# How long the camera takes to move over line 60's answer as it arrives, in seconds: long enough to
# see that its first sentence carries its conclusion, not to read all its 35 words.
READ = 3.2
# How long the card's gist holds still in view before its option is pressed, in seconds: the
# question and the recommended option's label, 10 words read at the same pace, and a beat more.
CHOOSE = 3.2
# The video's colors: the dark page's ground, its ink, its muted ink, and spot's pink.
GROUND, INK, MUTED, PINK = (18, 14, 17), (255, 255, 255), (205, 190, 198), (245, 116, 170)
FONTS = Path("/usr/share/fonts/opentype/inter")
# How each sound plays, by its file of sounds.py: where in the file it starts, in seconds, past the
# silence before it, and how loud, as each file comes at its own loudness: a press and the typing
# stay under the rest, and the impact rings loudest.
SOUNDS = {
    "typing": (0.0, 0.6),
    "click": (0.0, 0.5),
    "answer": (0.08, 1.3),
    "fixed": (0.3, 1.35),
    "whoosh": (0.24, 0.32),
    "impact": (0.15, 1.0),
}
# Each scene's title, and its caption in the band, in the scenes' order.
TITLES = {
    "point": (
        "Point at the exact line",
        "Press the line your feedback is about, and comment on it right there.",
    ),
    "go_on": (
        "Keep going, no waiting",
        "Comment on the next place at once. Each comment shows Waiting, Doing, or Done.",
    ),
    "card": (
        "Choose on a card",
        "When Claude Code asks you to choose, pick an answer on a card in the thread.",
    ),
    "fixed": (
        "See it fixed, right there",
        "Claude Code edits the file, and the page shows the change with no reload.",
    ),
    "html": (
        "Point at a slide as you see it",
        "Press Point in an HTML file and click what you mean. spot finds its lines.",
    ),
    "allow": (
        "Allow it from the page",
        "When Claude Code asks to edit a file, allow it on a card in the thread.",
    ),
    "translate": (
        "Read it in your language",
        "Press Translate, and a file in Japanese reads in English, its code as written.",
    ),
}
# How long spot's name and what it does show over the whole frame, in seconds, read once.
NAME = 2.4
# spot's name, the line that says what it does, as spot's README opens with it, and the line under.
LOGO, LINE, KIND = (
    "spot",
    "Comment on any line. Claude Code takes it from there.",
    "A Claude Code plugin",
)
# The opening's title and caption in the band, from /spot:up typed to the page it opens.
START = ("Start with /spot:up", "Run it in Claude Code, then open the address it gives.")
# The address that /spot:up gives on a first run outside a sandbox, on the first port of spot's
# range, which the terminal shows, as the recording's own server listens on PORT.
SHOWN = f"http://127.0.0.1:7531/#token={TOKEN}"
# The closing message, its last words in spot's pink, and the line under it.
MESSAGE = ("Point at it. Talk it through. ", "See it fixed.")
UNDER = "spot, a Claude Code plugin"
# How long the closing message holds, in seconds, until the video ends.
HOLD = 4.5


class UnixConnection(http.client.HTTPConnection):
    def __init__(self, path):
        super().__init__("localhost")
        self.path = path

    def connect(self):
        self.sock = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
        self.sock.connect(self.path)


def asked_of(command):
    """The words a worker gets for a comment or reply, as hooks/commands.ts gives them."""
    params = command["params"]
    said = params["comment"].strip()
    if command["command"] == "reply":
        return f"The user's reply in the thread:\n\n{said}"
    start, end = params["start"], params["end"]
    lines = f"line {start}" if start == end else f"lines {start}-{end}"
    return f"A comment from spot's page on {params['path']}, {lines}:\n\n{said}"


class Mod:
    """Stands in for spot's mod and its workers, replaying replies.json's works step by step."""

    def __init__(self, sock, project, replies):
        self.sock = sock
        self.project = project
        self.works = {work["name"]: work for work in replies["works"]}
        self.played = dict.fromkeys(self.works, 0)
        self.translated = replies["translated"]
        self.ids = {}
        self.asking = {}
        self.running = True

    def call(self, method, path, body=None):
        connection = UnixConnection(self.sock)
        connection.request(method, path, None if body is None else json.dumps(body))
        answer = connection.getresponse().read()
        connection.close()
        return answer

    def session(self):
        context = {"tokens": 41_800, "window": 200_000, "percent": 21}
        self.call("POST", "/session", {"isBusy": False, "branch": "main", "context": context})

    def take(self, command):
        asked = asked_of(command)
        name = next((name for name, work in self.works.items() if work["asked"] == asked), None)
        if name is None:
            raise RuntimeError(f"replies.json holds no work on {asked!r}")
        self.ids[name] = command["id"]
        return {"taken": True}

    def translate(self, params):
        for block in self.translated:
            if all(block[key] == params[key] for key in ("text", "language", "form")):
                return block["result"]
        return {"error": f"replies.json holds no translation of {params['text']!r}"}

    def carry(self, command):
        name = command["command"]
        if name in ("comment", "reply"):
            return self.take(command)
        if name == "translate":
            return self.translate(command["params"])
        ran = subprocess.run(
            ["bun", str(PLUGIN / "scripts" / f"{name}.ts")],
            input=json.dumps(command["params"]),
            capture_output=True,
            text=True,
            cwd=self.project,
            check=False,
        )
        return json.loads(ran.stdout) if ran.returncode == 0 else {"error": ran.stderr}

    def loop(self):
        while self.running:
            try:
                commands = json.loads(self.call("GET", "/commands"))
            except OSError:
                commands = []
            if any(command["command"] == "translate" for command in commands):
                time.sleep(HAIKU)
            for command in commands:
                result = self.carry(command)
                self.call("POST", "/results", {"id": command["id"], "result": result})
            time.sleep(PULL)

    def sent(self, name):
        """Waits until the page has sent the comment or reply of the work `name`."""
        for _ in range(100):
            if name in self.ids:
                return
            time.sleep(0.05)
        raise RuntimeError(f"the page never sent the {name} of replies.json")

    def step(self, name):
        """Plays the next step of the work `name`, and gives it."""
        work = self.works[name]
        step = work["steps"][self.played[name]]
        self.played[name] += 1
        asking = self.asking.pop(name, None)
        if asking is not None:
            asking.join(timeout=10)
        if "files" in step:
            for path, text in step["files"].items():
                (self.project / path).write_text(text)
        elif step["post"] == "/permissions":
            body = json.loads(json.dumps(step["body"]).replace(STAND_IN, str(self.project)))
            # The answer waits until the page decides, as spot's mod does.
            asking = threading.Thread(
                target=self.call, args=("POST", "/permissions", {"id": self.ids[name], **body})
            )
            asking.start()
            self.asking[name] = asking
        else:
            self.call("POST", step["post"], {"id": self.ids[name], **step["body"]})
        return step

    def left(self):
        return {name: len(work["steps"]) - self.played[name] for name, work in self.works.items()}


OVERLAY = """
(() => {
  const style = document.createElement("style");
  style.textContent = `
    #video-cursor { position: fixed; z-index: 99999; pointer-events: none; width: 22px;
      height: 22px; left: 640px; top: 300px; transition: left 350ms cubic-bezier(.4,0,.2,1),
      top 350ms cubic-bezier(.4,0,.2,1), transform 80ms; }
    #video-cursor.down { transform: scale(0.85); }
    .video-ripple { position: fixed; z-index: 99998; pointer-events: none; width: 40px;
      height: 40px; margin: -20px 0 0 -20px; border: 3px solid #f574aa; border-radius: 50%;
      animation: video-ripple 500ms ease-out forwards; }
    @keyframes video-ripple { from { transform: scale(0.2); opacity: 1; }
      to { transform: scale(1.4); opacity: 0; } }`;
  document.head.append(style);
  const cursor = document.createElement("div");
  cursor.id = "video-cursor";
  cursor.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 2l16 10-7
    1.5L9.5 21z" fill="#fff" stroke="#000" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
  document.body.append(cursor);
  // The cursor glides to where the next press lands, as the pointer's own events stop at the
  // frame of an HTML file.
  window.videoCursor = (x, y) => {
    cursor.style.left = `${x - 3}px`;
    cursor.style.top = `${y - 2}px`;
  };
  window.videoPress = (x, y) => {
    cursor.classList.add("down");
    setTimeout(() => cursor.classList.remove("down"), 160);
    const ripple = document.createElement("div");
    ripple.className = "video-ripple";
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;
    document.body.append(ripple);
    setTimeout(() => ripple.remove(), 600);
  };
  // Chromium's screencast sends no frame for a scroll alone, so a dot that no one sees changes
  // its color in each frame for a while, and each frame of the scroll comes.
  const nudge = document.createElement("div");
  nudge.style.cssText = "position: fixed; left: 0; top: 0; width: 1px; height: 1px; opacity: 0.01";
  document.body.append(nudge);
  window.videoNudge = (ms) => {
    const until = performance.now() + ms;
    const step = (now) => {
      nudge.style.background = nudge.style.background === "red" ? "blue" : "red";
      if (now < until) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
})
"""

# Claude Code's terminal lies over spot's page until the page opens, so that the page shows as it
# was made ready before the screencast started.
TERMINAL = """
(() => {
  const style = document.createElement("style");
  style.textContent = `
    #video-terminal { position: fixed; inset: 0; z-index: 99990; background: #241e23;
      color: #e3d8de; font: 21px/1.55 ui-monospace, "SF Mono", Menlo, Consolas, monospace;
      transition: opacity 300ms; }
    #video-terminal .bar { height: 34px; background: #352e33; display: flex; align-items: center;
      gap: 8px; padding: 0 14px; }
    #video-terminal .bar i { width: 12px; height: 12px; border-radius: 50%; background: #4f454c; }
    #video-terminal pre { margin: 0; padding: 28px 36px; white-space: pre-wrap; font: inherit; }
    #video-terminal .muted { color: #b0a1aa; }
    #video-terminal .dot { color: #f574aa; }
    #video-terminal .caret { background: #e3d8de; }`;
  document.head.append(style);
  const terminal = document.createElement("div");
  terminal.id = "video-terminal";
  terminal.innerHTML = `<div class="bar"><i></i><i></i><i></i></div><pre></pre>`;
  document.body.append(terminal);
  window.videoScreen = (html) => { terminal.querySelector("pre").innerHTML = html; };
  window.videoLeave = () => {
    terminal.style.opacity = "0";
    setTimeout(() => terminal.remove(), 300);
  };
})
"""
PROMPT = '<span class="muted">❯</span> '


def started():
    """Claude Code's answer to /spot:up outside a sandbox: the call of spot's tool start, its result
    as hooks/sandbox.ts gives it, and the reply that says it, as skills/up/SKILL.md asks."""
    found = "spot found SANDBOX_NAME unset, so this session runs outside a Docker Sandbox (sbx)."
    return (
        '<span class="dot">●</span> spot - start (MCP)\n'
        f'<span class="muted">  ⎿  {found} Open {SHOWN}</span>\n\n'
        f'<span class="dot">●</span> {found} Open this address:\n\n'
        f'  <span id="video-address">{SHOWN}</span>\n'
    )


class Recorder:
    def __init__(self, page, frames):
        self.page = page
        self.frames = frames
        self.times = []
        self.sounds = []
        self.chapters = []
        self.shots = []
        self.began = self.ended = self.named = self.ending = 0.0
        self.cdp = page.context.new_cdp_session(page)
        self.cdp.on("Page.screencastFrame", self.keep)

    def keep(self, frame):
        path = self.frames / f"{len(self.times):05d}.jpg"
        path.write_bytes(base64.b64decode(frame["data"]))
        self.times.append((path, frame["metadata"]["timestamp"]))
        self.cdp.send("Page.screencastFrameAck", {"sessionId": frame["sessionId"]})

    def start(self):
        size = {"maxWidth": VIEWPORT["width"] * SCALE, "maxHeight": VIEWPORT["height"] * SCALE}
        self.cdp.send("Page.startScreencast", {"format": "jpeg", "quality": 90, **size})
        self.began = time.time()
        # A page at rest paints no frame, so the first frame comes only once something moves.
        self.page.evaluate("window.videoNudge(300)")

    def stop(self):
        """A page at rest paints no frame, so the last frame kept holds until now."""
        self.cdp.send("Page.stopScreencast")
        self.ended = time.time()

    def now(self):
        return time.time() - self.began

    def sound(self, name, length=None):
        self.sounds.append((name, self.now(), length))

    def wait(self, seconds):
        self.page.wait_for_timeout(int(seconds * 1000))

    def chapter(self, key):
        title, words = TITLES[key]
        self.chapters.append((self.now(), title, words))
        self.sound("whoosh")
        self.wait(LEAD)

    def look(self, *targets, move=MOVE):
        boxes = [t if isinstance(t, dict) else t.bounding_box() for t in targets]
        # Only the part of each box in view, as the lane runs the file's whole length.
        w, h = VIEWPORT["width"], VIEWPORT["height"]
        boxes = [
            {
                "x": max(b["x"], 0),
                "y": max(b["y"], 0),
                "width": min(b["x"] + b["width"], w) - max(b["x"], 0),
                "height": min(b["y"] + b["height"], h) - max(b["y"], 0),
            }
            for b in boxes
        ]
        if not boxes:
            self.shots.append((self.now(), None, move))
            return
        left = min(b["x"] for b in boxes)
        top = min(b["y"] for b in boxes)
        right = max(b["x"] + b["width"] for b in boxes)
        bottom = max(b["y"] + b["height"] for b in boxes)
        self.shots.append((self.now(), (left, top, right - left, bottom - top), move))

    def show_top(self, top, bottom):
        """Scrolls the thread's messages so that `top` lies at their top, as a card taller than
        half the list would show cut at the list's edge where it's centered, and checks that
        `bottom` ends inside the list."""
        self.page.evaluate("window.videoNudge(900)")
        top.evaluate(
            """(element) => {
              const list = element.closest("ol");
              list.scrollTo({ top: list.scrollTop + element.getBoundingClientRect().top
                - list.getBoundingClientRect().top - 4, behavior: "smooth" });
            }"""
        )
        self.wait(0.5)
        end = bottom.evaluate(
            """(element) => element.getBoundingClientRect().bottom
              - element.closest("ol").getBoundingClientRect().bottom"""
        )
        if end > 0:
            raise RuntimeError(f"the thread's list cuts the card's last {end:.0f}px")

    def place(self, locator, at):
        """Scrolls the page so that `locator`'s top lies `at` of the way down the page's view."""
        self.page.evaluate("window.videoNudge(900)")
        locator.evaluate(
            """(element, at) => {
              element.scrollIntoView({ block: "start" });
              const top = element.getBoundingClientRect().top;
              let box = element.parentElement;
              while (box && !(box.scrollHeight > box.clientHeight
                && /(auto|scroll)/.test(getComputedStyle(box).overflowY))) box = box.parentElement;
              (box || document.scrollingElement).scrollBy({ top: top - innerHeight * at });
            }""",
            at,
        )
        self.wait(0.3)
        return locator.bounding_box()

    def bring(self, locator, center=False):
        """Scrolls `locator` into view where it lies out of it, or to the middle of its thread
        where `center` asks, as a thread's header covers what lies at its top, and gives its box."""
        box = locator.bounding_box()
        if center or box is None or box["y"] < 0 or box["y"] + box["height"] > VIEWPORT["height"]:
            self.page.evaluate("window.videoNudge(900)")
            if center:
                locator.evaluate("(element) => element.scrollIntoView({ block: 'center' })")
            else:
                locator.scroll_into_view_if_needed()
            # The page scrolls smoothly, so the box is where it comes to rest once it ends.
            self.wait(0.5)
            box = locator.bounding_box()
        return box

    def point_at(self, locator):
        """Brings `locator` into view and the cursor onto it, and gives where it lies."""
        box = self.bring(locator)
        x, y = box["x"] + min(box["width"] / 2, 60), box["y"] + min(box["height"] / 2, 14)
        self.page.evaluate("([x, y]) => window.videoCursor(x, y)", [x, y])
        self.page.mouse.move(x, y, steps=6)
        self.wait(GLIDE)
        return x, y

    def press(self, locator):
        x, y = self.point_at(locator)
        self.sound("click")
        self.page.evaluate("([x, y]) => window.videoPress(x, y)", [x, y])
        self.page.mouse.click(x, y)

    def key(self, name):
        self.sound("click")
        self.page.keyboard.press(name)

    def type(self, text):
        self.sound("typing", len(text) * 0.032)
        self.page.keyboard.type(text, delay=30)

    def send(self):
        self.key("Enter")


def lane(page):
    return page.locator("#lane")


def beside(rec, target, below=170):
    """The box from `target` to the lane's right edge, with `below` left for the comment form or
    the thread that opens under `target`."""
    box, side = rec.bring(target), lane(rec.page).bounding_box()
    right = side["x"] + side["width"]
    return {
        "x": box["x"] - 16,
        "y": box["y"] - 40,
        "width": right - box["x"] + 16,
        "height": box["height"] + 40 + below,
    }


def tree_item(page, name):
    return page.get_by_role("tree").get_by_role("treeitem", name=re.compile(f"^{re.escape(name)}"))


def open_in_tree(rec, *names):
    """Presses each name in the file tree in turn, a folder opening as the tree shows it."""
    for name in names:
        item = tree_item(rec.page, name)
        item.wait_for()
        rec.press(item)
        rec.wait(0.25)


def thread_on(page, lines):
    return page.get_by_role("region", name=f"Thread on {lines}")


def row_of(page, lines):
    """The row of a thread in the lane, which shows its state, open or folded."""
    return lane(page).get_by_role("button", name=re.compile(rf"^{lines}\b"))


def comment_on(rec, target, text, below=170):
    rec.look(beside(rec, target, below))
    rec.wait(0.4)
    rec.press(target)
    rec.wait(0.3)
    rec.type(text)
    rec.wait(0.2)
    rec.send()


def said(mod, name):
    """Plays the next step of `name`, which the thread shows."""
    step = mod.step(name)
    assert step.get("post") in ("/messages", "/permissions"), step
    return step


def comment_text(mod, name):
    return mod.works[name]["asked"].split("\n\n", 1)[1]


def opening(rec, mod):
    """spot's name and what it does over the whole frame, as Titles draws it, then /spot:up typed in
    Claude Code's terminal, its answer, and the page that its address opens. The folders lie open
    in the page's tree under the terminal, as a user who has looked through the project left
    them."""
    page = rec.page
    page.goto(f"{ADDRESS}#token={TOKEN}")
    page.evaluate(OVERLAY)
    for name in ("docs", "src", "tidy"):
        tree_item(page, name).click()
        tree_item(page, {"docs": "slides.html", "src": "tidy", "tidy": "cli.py"}[name]).wait_for()
    page.evaluate(TERMINAL)
    show = "(html) => window.videoScreen(html)"
    page.evaluate(show, f'{PROMPT}<span class="caret"> </span>')
    page.wait_for_timeout(300)
    mod.session()
    rec.start()
    prompt = {"x": 0, "y": 0, "width": 560, "height": 160}
    rec.look(prompt)
    rec.sound("whoosh")
    rec.wait(NAME)
    rec.named = rec.now()
    rec.wait(0.15)
    command = "/spot:up"
    rec.sound("typing", len(command) * 0.07)
    for end in range(1, len(command) + 1):
        page.evaluate(show, f'{PROMPT}{command[:end]}<span class="caret"> </span>')
        rec.wait(0.07)
    rec.wait(0.25)
    # Enter sounds alone, as the page's focus lies in its tree under the terminal.
    rec.sound("click")
    page.evaluate(show, f'{PROMPT}{command}\n\n<span class="muted">✻ Running…</span>')
    rec.look({"x": 0, "y": 0, "width": 760, "height": 200})
    rec.wait(0.5)
    page.evaluate(show, f"{PROMPT}{command}\n\n{started()}")
    rec.sound("answer")
    address = page.locator("#video-address")
    rec.look({"x": 0, "y": 0, "width": WIDTH, "height": address.bounding_box()["y"] + 40})
    rec.wait(1.2)
    rec.press(address)
    page.evaluate("window.videoNudge(600)")
    page.evaluate("window.videoLeave()")
    rec.look()
    rec.wait(0.5)


def point(rec, mod):
    page = rec.page
    rec.chapter("point")
    open_in_tree(rec, "README.md")
    paragraph = page.get_by_text("Install tidy with pip:")
    paragraph.wait_for()
    rec.wait(0.2)
    comment_on(rec, paragraph, comment_text(mod, "python"))
    mod.sent("python")
    rec.wait(0.26)
    mod.step("python")
    thread = thread_on(page, "line 7")
    thread.wait_for()
    rec.look(paragraph, thread)
    rec.wait(0.8)
    said(mod, "python")
    rec.sound("answer")
    rec.look(thread)
    rec.wait(1.8)


def go_on(rec, mod):
    page = rec.page
    rec.chapter("go_on")
    block = page.locator("pre").get_by_text("tidy notes.txt")
    comment_on(rec, block, comment_text(mod, "folder"), below=150)
    mod.sent("folder")
    thread_on(page, "line 18").wait_for()
    rec.look(row_of(page, "line 7"), thread_on(page, "line 18"))
    rec.wait(1.0)
    rec.look(page.get_by_role("tree"))
    open_in_tree(rec, "cli.py")
    line = page.get_by_role("button", name="Line 60", exact=True)
    line.wait_for()
    comment_on(rec, line, comment_text(mod, "read"), below=120)
    mod.sent("read")
    rec.wait(0.26)
    mod.step("read")
    thread = thread_on(page, "line 60")
    thread.wait_for()
    rec.look(thread)
    rec.wait(0.5)
    said(mod, "read")
    rec.sound("answer")
    # The answer comes under the first word, so the page lifts that word to the top of its view,
    # above the notice that the comment was sent, and the camera waits on it.
    first = thread.get_by_text("Looking at why line 60", exact=False)
    box = rec.place(first, 0.2)
    rec.look({**thread.bounding_box(), "y": box["y"] - 8, "height": 120})
    rec.wait(0.5)
    said(mod, "read")
    rec.sound("answer")
    answer = thread.get_by_text("It needs the whole text", exact=False)
    answer.wait_for()
    notice = page.get_by_text("Comment on line 60 sent", exact=False)
    end = answer.bounding_box()
    bottom = end["y"] + end["height"]
    shown = notice.count() and notice.first.is_visible()
    if shown and bottom > notice.first.bounding_box()["y"]:
        raise RuntimeError("the notice that the comment was sent covers line 60's answer")
    if bottom > box["y"] - 8 + 250:
        raise RuntimeError("line 60's answer runs past the camera's view")
    # The camera moves down from the first word over the answer as it arrives, its first sentence
    # staying in view.
    rec.look({**thread.bounding_box(), "y": end["y"], "height": end["height"] + 70}, move=READ)
    rec.wait(0.6)
    mod.step("read")
    rec.wait(READ - 0.6)
    # The card of line 7 comes, and its worker ends, so that the comment on line 18 starts.
    said(mod, "python")
    mod.step("python")
    rec.sound("answer")
    rec.look(page.get_by_role("tree"))
    mod.step("folder")


def card(rec, mod):
    page = rec.page
    rec.chapter("card")
    open_in_tree(rec, "README.md")
    row = row_of(page, "line 7")
    row.wait_for()
    rec.look(row, row_of(page, "line 18"))
    rec.press(row)
    question = page.get_by_role("region", name="Claude Code's question")
    question.wait_for()
    said(mod, "folder")
    # The thread scrolls to its end as the card comes, so the camera finds the question after.
    rec.wait(0.3)
    choice = question.locator("label").filter(has_text="3.11 or later")
    rec.show_top(question.locator("legend"), choice)
    # The camera holds on the question and the option's label, which the viewer reads, from the
    # moment it comes to rest, however long the page takes in between.
    rec.look(question.locator("legend"), choice.locator(":scope > span > span").first)
    still = rec.now() + MOVE
    # The cursor waits on the option's button, beside the text that the viewer reads.
    radio = choice.get_by_role("radio")
    rec.point_at(radio)
    rec.wait(max(still + CHOOSE - GLIDE - rec.now(), 0))
    rec.press(radio)
    rec.wait(0.2)
    rec.press(question.get_by_role("button", name="Send answer"))
    mod.sent("pick")
    rec.wait(0.06)
    mod.step("pick")


def fixed(rec, mod):
    page = rec.page
    rec.chapter("fixed")
    said(mod, "folder")
    said(mod, "pick")
    rec.look(thread_on(page, "line 7").locator(":scope > ol > li").nth(1))
    rec.wait(1.6)
    mod.step("pick")
    line = page.get_by_text("tidy needs Python 3.11 or later", exact=False).first
    line.wait_for()
    rec.sound("fixed")
    rec.look(line, page.get_by_text("pip install tidy", exact=True))
    rec.wait(0.4)
    said(mod, "pick")
    mod.step("folder")
    rec.wait(2.4)
    mod.step("pick")


def html(rec, mod):
    page = rec.page
    rec.chapter("html")
    rec.look()
    open_in_tree(rec, "slides.html")
    slide = page.frame_locator("iframe")
    slide.locator("h1").wait_for()
    rec.press(slide.locator("h1"))
    rec.key("ArrowRight")
    rec.wait(0.2)
    rec.key("ArrowRight")
    rec.wait(0.2)
    rec.press(page.get_by_role("button", name="Point"))
    block = slide.locator("pre")
    rec.point_at(block)
    rec.wait(0.1)
    rec.press(block)
    form = lane(page).get_by_role("textbox", name="Comment on lines 31-32")
    form.wait_for()
    rec.look(block, form)
    rec.wait(0.3)
    rec.type(comment_text(mod, "slides"))
    rec.wait(0.2)
    rec.send()
    mod.sent("slides")
    rec.wait(0.06)
    mod.step("slides")
    rec.wait(0.8)
    said(mod, "slides")
    rec.sound("answer")
    rec.wait(1.1)


def allow(rec, mod):
    page = rec.page
    rec.chapter("allow")
    said(mod, "slides")
    asked = page.get_by_role("region", name="Claude Code's permission request")
    asked.wait_for()
    rec.sound("answer")
    rec.wait(SETTLE)
    rec.bring(asked.get_by_text("Claude Code asks to use Edit"), center=True)
    rec.look(asked)
    rec.wait(1.5)
    rec.press(asked.get_by_role("button", name="Allow"))
    rec.wait(0.3)
    mod.step("slides")
    page.frame_locator("iframe").get_by_text("tidy --check notes.txt").wait_for()
    rec.sound("fixed")
    rec.look(page.frame_locator("iframe").locator("pre"), thread_on(page, "lines 31-32"))
    rec.wait(0.4)
    said(mod, "slides")
    rec.wait(1.1)
    mod.step("slides")
    rec.wait(0.3)


def translate(rec):
    page = rec.page
    rec.chapter("translate")
    rec.look()
    open_in_tree(rec, "design.md")
    heading = page.get_by_role("heading", name="tidy の設計メモ")
    heading.wait_for()
    rec.look(heading, page.get_by_text("大きなファイルを扱う"))
    rec.wait(0.5)
    rec.press(page.get_by_role("button", name="Translate"))
    page.get_by_role("heading", name="Design notes for tidy").wait_for()
    rec.sound("fixed")
    rec.wait(1.6)


def message(rec):
    """The closing message lies over the whole frame, as Titles draws it."""
    rec.page.evaluate("document.getElementById('video-cursor').style.display = 'none'")
    rec.ending = rec.now()
    rec.sound("impact")
    rec.wait(HOLD)


def scenes(rec, mod):
    opening(rec, mod)
    point(rec, mod)
    go_on(rec, mod)
    card(rec, mod)
    fixed(rec, mod)
    html(rec, mod)
    allow(rec, mod)
    translate(rec)
    message(rec)
    left = {name: count for name, count in mod.left().items() if count}
    if left:
        raise RuntimeError(f"the video left steps of replies.json unplayed: {left}")


def serve(project, work, sock):
    env = {
        "SPOT_TOKEN": TOKEN,
        "SPOT_ADDRESS": "127.0.0.1",
        "SPOT_PORT": str(PORT),
        "SPOT_SOCKET": sock,
        "SPOT_DATA": str(work / "data"),
    }
    server = subprocess.Popen(
        ["bun", str(PLUGIN / "server" / "index.ts")],
        cwd=project,
        env={**os.environ, **env},
        stdout=subprocess.PIPE,
    )
    if not server.stdout.readline().startswith(b"ready "):
        sys.exit("record.py: spot's server didn't start")
    return server


def record(project, work):
    replies = json.loads((HERE / "replies.json").read_text())
    # A socket's path holds at most 103 bytes, which a work folder's path may pass.
    sock = str(Path(tempfile.gettempdir()) / f"spot-video-{os.getpid()}.sock")
    (work / "data").mkdir(parents=True)
    (work / "frames").mkdir()
    server = serve(project, work, sock)
    mod = Mod(sock, project, replies)
    thread = threading.Thread(target=mod.loop, daemon=True)
    thread.start()
    try:
        with sync_playwright() as playwright:
            # Chromium paints the screencast at the device scale only when its flag sets it.
            browser = playwright.chromium.launch(args=[f"--force-device-scale-factor={SCALE}"])
            page = browser.new_page(
                viewport=VIEWPORT, device_scale_factor=SCALE, color_scheme="dark", locale="en-US"
            )
            rec = Recorder(page, work / "frames")
            scenes(rec, mod)
            rec.stop()
            browser.close()
    finally:
        mod.running = False
        mod.call("POST", "/stop")
        server.wait(timeout=10)
    return rec


def ease(x):
    x = min(max(x, 0.0), 1.0)
    return 4 * x**3 if x < 0.5 else 1 - (-2 * x + 2) ** 3 / 2


class Camera:
    def __init__(self, shots):
        # The camera starts where the first shot looks, so that the first frame shows its place.
        first = (0.0, self.view(shots[0][1]), MOVE)
        self.views = [first] + [(at, self.view(box), move) for at, box, move in shots]

    @staticmethod
    def view(box):
        w, h = VIEWPORT["width"], VIEWPORT["height"]
        if box is None:
            return (w / 2, h / 2, 1.0)
        x, y, bw, bh = box
        zoom = min(ZOOM, w / (bw + 64), h / (bh + 64))
        zoom = max(zoom, 1.0)
        half_w, half_h = w / zoom / 2, h / zoom / 2
        cx = min(max(x + bw / 2, half_w), w - half_w)
        cy = min(max(y + bh / 2, half_h), h - half_h)
        return (cx, cy, zoom)

    def at(self, t):
        start, view, move = self.views[0]
        before = view
        for at, next_view, next_move in self.views[1:]:
            if at > t:
                break
            before = self.position(before, view, at - start, move)
            start, view, move = at, next_view, next_move
        return self.position(before, view, t - start, move)

    @staticmethod
    def position(before, view, since, move):
        p = ease(since / move)
        drifted = view[2] * (1 + DRIFT * min(since, DRIFTING))
        zoom = math.exp(math.log(before[2]) + (math.log(drifted) - math.log(before[2])) * p)
        return (before[0] + (view[0] - before[0]) * p, before[1] + (view[1] - before[1]) * p, zoom)


def font(name, size):
    return ImageFont.truetype(str(FONTS / f"{name}.otf"), size)


class Titles:
    def __init__(self, chapters, named, ending):
        self.chapters = chapters
        self.named = named
        self.ending = ending
        self.logo = font("InterDisplay-Bold", 120)
        self.line = font("Inter-Medium", 28)
        self.step = font("Inter-SemiBold", 20)
        self.big = font("InterDisplay-Bold", 52)
        self.title = font("Inter-Bold", 28)
        self.words = font("Inter-Regular", 21)
        self.message = font("InterDisplay-Bold", 58)
        self.under = font("Inter-Medium", 26)

    def draw(self, frame, t):
        draw = ImageDraw.Draw(frame, "RGBA")
        draw.rectangle((0, HEIGHT - BAND, WIDTH, HEIGHT), fill=GROUND)
        if t >= self.ending:
            self.closing(frame, t - self.ending)
            return
        draw.line((0, HEIGHT - BAND, WIDTH, HEIGHT - BAND), fill=(79, 69, 76), width=1)
        if t < self.chapters[0][0]:
            self.caption(draw, None, *START, t - self.named)
            if t < self.named + 0.4:
                self.name(frame, t)
            return
        index = max(i for i, (at, _, _) in enumerate(self.chapters) if at <= t)
        at, title, words = self.chapters[index]
        since = t - at
        if since < CARD:
            self.card(frame, index, title, since)
        self.caption(draw, index, title, words, since - CARD + 0.3)

    def name(self, frame, t):
        """spot's name and what it does, whole from the first frame, which the README shows before
        the video plays, rising slowly as they're read, then fading to the terminal."""
        alpha = max(0.0, min(1.0, (self.named + 0.4 - t) / 0.4))
        draw = ImageDraw.Draw(frame, "RGBA")
        draw.rectangle((0, 0, WIDTH, HEIGHT), fill=(*GROUND, int(255 * alpha)))
        a = int(255 * alpha)
        lift = 10 - 20 * t / (self.named + 0.4)
        y = HEIGHT / 2 - 50 + lift
        draw.text((WIDTH / 2, y), LOGO, font=self.logo, fill=(*PINK, a), anchor="ms")
        draw.text((WIDTH / 2, y + 70), LINE, font=self.line, fill=(*INK, a), anchor="ms")
        draw.text((WIDTH / 2, y + 120), KIND, font=self.step, fill=(*MUTED, a), anchor="ms")

    def card(self, frame, index, title, since):
        """The title lies on a plate at the top of the page, which shows on under it."""
        alpha = max(0.0, min(1.0, since / 0.25, (CARD - since) / 0.3))
        draw = ImageDraw.Draw(frame, "RGBA")
        a = int(255 * alpha)
        width = draw.textlength(title, font=self.big) + 96
        left, top = (WIDTH - width) / 2, 26
        draw.rounded_rectangle(
            (left, top, left + width, top + 124), radius=18, fill=(*GROUND, int(232 * alpha))
        )
        step = f"{index + 1:02d} / {len(self.chapters):02d}"
        draw.text((WIDTH / 2, top + 40), step, font=self.step, fill=(*PINK, a), anchor="ms")
        draw.text((WIDTH / 2, top + 100), title, font=self.big, fill=(*INK, a), anchor="ms")

    def closing(self, frame, since):
        """The message fades in over the whole frame, and holds on a still ground once it's in."""
        p = ease(since / 0.6)
        draw = ImageDraw.Draw(frame, "RGBA")
        draw.rectangle((0, 0, WIDTH, HEIGHT), fill=(*GROUND, int(255 * p)))
        a = int(255 * p)
        lift = int(14 * (1 - p))
        said, pink = MESSAGE
        left = (WIDTH - draw.textlength(said + pink, font=self.message)) / 2
        y = HEIGHT / 2 + lift
        draw.text((left, y), said, font=self.message, fill=(*INK, a), anchor="ls")
        left += draw.textlength(said, font=self.message)
        draw.text((left, y), pink, font=self.message, fill=(*PINK, a), anchor="ls")
        draw.text((WIDTH / 2, y + 60), UNDER, font=self.under, fill=(*MUTED, a), anchor="ms")

    def caption(self, draw, index, title, words, since):
        if since <= 0:
            return
        p = ease(since / 0.4)
        a = int(255 * p)
        shift = int(14 * (1 - p))
        top = HEIGHT - BAND
        # The opening's caption has no number, as it's no scene.
        left = 32
        if index is not None:
            draw.rounded_rectangle((32, top + 30, 76, top + 74), radius=10, fill=(*PINK, a))
            draw.text(
                (54, top + 53), f"{index + 1}", font=self.title, fill=(*GROUND, a), anchor="mm"
            )
            left = 100
        draw.text((left + shift, top + 44), title, font=self.title, fill=(*INK, a), anchor="ls")
        draw.text((left + shift, top + 78), words, font=self.words, fill=(*MUTED, a), anchor="ls")


def film(rec, out):
    camera = Camera(rec.shots)
    titles = Titles(rec.chapters, rec.named, rec.ending)
    times = [(path, at - rec.began) for path, at in rec.times]
    length = rec.ended - rec.began
    index, shown, image = 0, -1, None
    page_size = (VIEWPORT["width"], VIEWPORT["height"])
    for n in range(int(length * FPS)):
        t = n / FPS
        while index + 1 < len(times) and times[index + 1][1] <= t:
            index += 1
        if index != shown:
            image, shown = Image.open(times[index][0]).convert("RGB"), index
        cx, cy, zoom = camera.at(t)
        half_w, half_h = page_size[0] / zoom / 2, page_size[1] / zoom / 2
        scale = image.width / page_size[0]
        box = tuple(v * scale for v in (cx - half_w, cy - half_h, cx + half_w, cy + half_h))
        frame = Image.new("RGB", (WIDTH, HEIGHT), GROUND)
        frame.paste(image.resize(page_size, Image.Resampling.LANCZOS, box=box), (0, 0))
        titles.draw(frame, t)
        out.write(frame.tobytes())
    return length


def mix(rec, length):
    """Input 0 of ffmpeg is the video, so the sounds come as inputs from 1 on, in their order."""
    parts = [f"anullsrc=r=44100:cl=stereo,atrim=0:{length:.3f}[quiet]"]
    for index, (name, at, sound_length) in enumerate(rec.sounds, start=1):
        start, gain = SOUNDS[name]
        end = f":{start + sound_length:.3f}" if sound_length else ""
        fade = f",afade=t=out:st={sound_length - 0.15:.3f}:d=0.15" if sound_length else ""
        delay = int(at * 1000)
        parts.append(
            f"[{index}:a]atrim={start:.3f}{end},asetpts=PTS-STARTPTS{fade},volume={gain},"
            f"aresample=44100,aformat=channel_layouts=stereo,adelay={delay}|{delay}[s{index}]"
        )
    names = "".join(f"[s{index}]" for index in range(1, len(rec.sounds) + 1))
    parts.append(
        f"[quiet]{names}amix=inputs={len(rec.sounds) + 1}:normalize=0,"
        "alimiter=limit=0.9:level=disabled[sound]"
    )
    return ";".join(parts)


def encode(rec, sounds, work, out):
    length = rec.ended - rec.began
    inputs = []
    for name, _, _ in rec.sounds:
        inputs += ["-i", str(sounds / f"{name}.mp3")]
    frames = ["-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{WIDTH}x{HEIGHT}", "-r", str(FPS)]
    video = ["-pix_fmt", "yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "24"]
    audio = ["-c:a", "aac", "-b:a", "160k"]
    ffmpeg = subprocess.Popen(
        ["ffmpeg", "-y", "-loglevel", "error", *frames, "-i", "-", *inputs]
        + ["-filter_complex", mix(rec, length), "-map", "0:v", "-map", "[sound]"]
        + [*video, *audio, "-t", f"{length:.2f}", "-movflags", "+faststart", str(out)],
        stdin=subprocess.PIPE,
    )
    film(rec, ffmpeg.stdin)
    ffmpeg.stdin.close()
    if ffmpeg.wait() != 0:
        sys.exit("record.py: ffmpeg failed")
    log = "\n".join(f"{at:6.2f}s {name} {span or ''}" for name, at, span in rec.sounds)
    (work / "sounds.txt").write_text(log + "\n")
    shots = "\n".join(f"{at:6.2f}s {box} {move}" for at, box, move in rec.shots)
    (work / "shots.txt").write_text(shots + "\n")
    chapters = "\n".join(f"{at:6.2f}s {title}" for at, title, _ in rec.chapters)
    opening = f"  0.00s spot's name\n{rec.named:6.2f}s /spot:up\n"
    (work / "chapters.txt").write_text(
        f"{opening}{chapters}\n{rec.ending:6.2f}s the closing message\n"
    )


def main(project, sounds, work, out):
    rec = record(project, work)
    length = rec.ended - rec.began
    print(f"{len(rec.times)} frames, {length:.1f}s, the message at {rec.ending:.1f}s")
    encode(rec, sounds, work, out)


if __name__ == "__main__":
    if len(sys.argv) != 5:
        sys.exit(__doc__)
    main(*(Path(arg).resolve() for arg in sys.argv[1:]))
