"""Records spot's concept movie: spot's name, /spot:up in Claude Code's terminal, and spot's page
on the demo project, driven by headless Chromium.

It starts spot's server on the demo project, as pull-request.sh makes it, and stands in for spot's
mod: it runs the page's scripts, and replays the real work of spot's workers and Haiku's real
translations of replies.json, which replies.ts got from Claude Code. Each work's steps come in
their recorded order, each comment taken only by the work recorded for it on the same place, at the
moments the scenes set, so that each scene fits its seconds. It records each frame that Chromium
paints, and what each scene does: its headline and where the camera looks. Then it films the frames
as the camera moves, lays the headlines over them, and encodes them with the sound design of
sounds.py into an MP4.

    uv run --no-project --python 3.13 --with playwright==1.65.3 --with pillow==12.0.0 \\
        --with numpy==2.3.5 python -I dev/spot/video/record.py \\
        <demo project> <work folder> <video.mp4>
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
# Python's isolated mode leaves the script's own folder off the path, where sounds.py lies.
sys.path.insert(0, str(HERE))
import sounds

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
# The branch that pull-request.sh checks out, and its pull request, as the mod's header gives them.
# The demo project's pull request lies on no GitHub, so the mod's gh answers as gh does for one.
BRANCH = "add-tabs-option"
PULL_REQUEST = {"number": 7, "url": "https://github.com/example/tidy/pull/7", "state": "open"}
GH = """#!/bin/sh
[ "$*" = "pr view --json baseRefName" ] || exit 1
echo '{"baseRefName":"main"}'
"""
# The video's size. The page lies above a band of the headlines, so that no headline covers it.
WIDTH, HEIGHT, BAND = 1280, 720, 104
VIEWPORT = {"width": WIDTH, "height": HEIGHT - BAND}
# Chromium paints the page at twice its size, so that the camera's zoom keeps the text sharp.
SCALE = 2
FPS = 30
# How far the camera zooms at most, so that a close-up still shows what lies around its subject.
ZOOM = 1.9
# How long the camera takes to move, in seconds.
MOVE = 0.7
# How fast the camera keeps pushing in on where it looks once it gets there, as a share of its zoom
# each second, so that no held view stands still.
DRIFT = 0.025
# How long the cursor takes to glide to where it presses, in seconds, as OVERLAY's transition.
GLIDE = 0.3
# How long a character takes to type, in seconds.
KEY = 0.022
# How long the card's gist holds in view before its option is pressed, in seconds: the question and
# the recommended option's label, read once.
CHOOSE = 2.6
# How long an answer's gist, its opening words, holds in view once it arrives, in seconds, read once
# as the camera drifts in on it.
GIST = 2.8
# How long an answer's gist holds in No waiting, in seconds, and the pace at which its comments are
# made, as a share of the time they'd take elsewhere, as there the viewer needs to see each comment
# go and each answer come, and to read only the answer's opening words.
GLANCE, BRISK = 1.6, 0.5
# How much of an answer the camera frames for its gist, from its top, in the page's pixels: its
# first lines, which carry its conclusion.
GIST_HEIGHT = 92
# The video's colors: the dark page's ground, its ink, its muted ink, and spot's pink.
GROUND, INK, MUTED, PINK = (18, 14, 17), (255, 255, 255), (205, 190, 198), (245, 116, 170)
FONTS = Path("/usr/share/fonts/opentype/inter")
MONO = Path("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf")
# Each scene's headline, in the scenes' order, as the storyboard of README.md gives it.
HEADLINES = {
    "point": "Point at the line",
    "talk": "Talk beside it",
    "fixed": "Fixed right there",
    "no_wait": "No waiting",
    "diff": "Point at the diff too",
    "html": "Point at it as you see it",
    "translate": "Read it in your language",
}
# How long spot's name and what it does show over the whole frame, in seconds, read once.
NAME = 2.0
# spot's name, the line that says what it does, as spot's README opens with it, and the line under.
LOGO, LINE, KIND = (
    "spot",
    "Comment on any line. Claude Code takes it from there.",
    "A Claude Code plugin",
)
# The opening's headline, from /spot:up typed to the page it opens.
START = "One command opens your review page"
# The address that /spot:up gives on a first run outside a sandbox, on the first port of spot's
# range, which the terminal shows, as the recording's own server listens on PORT.
SHOWN = f"http://127.0.0.1:7531/#token={TOKEN}"
# The commands that install spot, as spot's README gives them, which the closing frame shows.
INSTALL = ("claude plugin marketplace add lovaizu/ccpm", "claude plugin install spot@ccpm")
# How long the closing frame holds, in seconds, until the video ends.
HOLD = 6.0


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
    if "side" in params:
        lines += f" of the {params['side']} side of the pull request's diff"
    return f"A comment from spot's page on {params['path']}, {lines}:\n\n{said}"


class Mod:
    """Stands in for spot's mod and its workers, replaying replies.json's works step by step."""

    def __init__(self, sock, project, replies, bin):
        self.sock = sock
        self.project = project
        self.works = {work["name"]: work for work in replies["works"]}
        self.played = dict.fromkeys(self.works, 0)
        self.translated = replies["translated"]
        self.ids = {}
        self.asking = {}
        self.running = True
        self.env = {**os.environ, "PATH": f"{bin}{os.pathsep}{os.environ['PATH']}"}

    def call(self, method, path, body=None):
        connection = UnixConnection(self.sock)
        connection.request(method, path, None if body is None else json.dumps(body))
        answer = connection.getresponse().read()
        connection.close()
        return answer

    def session(self):
        context = {"tokens": 41_800, "window": 200_000, "percent": 21}
        header = {"branch": BRANCH, "pullRequest": PULL_REQUEST, "context": context}
        self.call("POST", "/session", {"isBusy": False, **header})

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
            env=self.env,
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


OVERLAY = """
(() => {
  const style = document.createElement("style");
  style.textContent = `
    #video-cursor { position: fixed; z-index: 99999; pointer-events: none; width: 22px;
      height: 22px; left: 640px; top: 300px; transition: left 300ms cubic-bezier(.4,0,.2,1),
      top 300ms cubic-bezier(.4,0,.2,1), transform 80ms; }
    #video-cursor.down { transform: scale(0.85); }
    .video-ripple { position: fixed; z-index: 99998; pointer-events: none; width: 40px;
      height: 40px; margin: -20px 0 0 -20px; border: 3px solid #f574aa; border-radius: 50%;
      animation: video-ripple 500ms ease-out forwards; }
    @keyframes video-ripple { from { transform: scale(0.2); opacity: 1; }
      to { transform: scale(1.4); opacity: 0; } }
    .video-glow { position: fixed; z-index: 99997; pointer-events: none; border-radius: 10px;
      border: 2px solid #f574aa; box-shadow: 0 0 22px 4px rgba(245, 116, 170, 0.5);
      animation: video-glow 1400ms ease-out forwards; }
    @keyframes video-glow { 0% { opacity: 0; } 20% { opacity: 1; } 100% { opacity: 0; } }`;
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
  // What arrives or changes glows once around its box, in place of a sound.
  window.videoGlow = (x, y, width, height) => {
    const glow = document.createElement("div");
    glow.className = "video-glow";
    Object.assign(glow.style, { left: `${x - 6}px`, top: `${y - 4}px`,
      width: `${width + 12}px`, height: `${height + 8}px` });
    document.body.append(glow);
    setTimeout(() => glow.remove(), 1500);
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
        self.headlines = []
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

    def wait(self, seconds):
        self.page.wait_for_timeout(int(seconds * 1000))

    def on_beat(self):
        """Waits for the next beat of sounds.py, so that each cut lands on it, and gives it."""
        beat = math.ceil(self.now() / sounds.BEAT) * sounds.BEAT
        self.wait(max(beat - self.now(), 0))
        return beat

    def headline(self, key):
        self.headlines.append((self.on_beat(), HEADLINES[key]))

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

    def glow(self, target):
        box = target if isinstance(target, dict) else target.bounding_box()
        self.page.evaluate(
            "(b) => window.videoGlow(b.x, b.y, b.width, b.height)",
            box,
        )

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
        self.wait(0.45)
        end = bottom.evaluate(
            """(element) => element.getBoundingClientRect().bottom
              - element.closest("ol").getBoundingClientRect().bottom"""
        )
        if end > 0:
            raise RuntimeError(f"the thread's list cuts the card's last {end:.0f}px")

    def bring(self, locator):
        """Scrolls `locator` into view where it lies out of it, and gives its box."""
        box = locator.bounding_box()
        if box is None or box["y"] < 0 or box["y"] + box["height"] > VIEWPORT["height"]:
            self.page.evaluate("window.videoNudge(900)")
            locator.scroll_into_view_if_needed()
            # The page scrolls smoothly, so the box is where it comes to rest once it ends.
            self.wait(0.45)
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
        self.page.evaluate("([x, y]) => window.videoPress(x, y)", [x, y])
        self.page.mouse.click(x, y)

    def type(self, text, key=KEY):
        self.page.keyboard.type(text, delay=int(key * 1000))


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


def open_in_tree(rec, path):
    """Presses the file of `path` in the file tree, and first each folder on its way that the tree
    shows closed."""
    *folders, name = path.split("/")
    for folder in folders:
        if not tree_item(rec.page, name).is_visible():
            item = tree_item(rec.page, folder)
            if item.get_attribute("aria-expanded") != "true":
                rec.press(item)
                rec.wait(0.2)
    item = tree_item(rec.page, name)
    item.wait_for()
    rec.press(item)
    rec.wait(0.2)


def thread_on(page, lines):
    return page.get_by_role("region", name=f"Thread on {lines}")


def row_of(page, lines):
    """The row of a thread in the lane, which shows its state, open or folded."""
    return lane(page).get_by_role("button", name=re.compile(rf"^{lines}\b"))


def last_said(thread):
    return thread.locator(":scope > ol > li").last


def dismiss(rec):
    """Closes spot's notice that the comment went, with its ×, as a user does once it's read, so
    that it covers no answer or card that comes in the thread above it."""
    close = rec.page.get_by_role("region", name="Notifications").get_by_role("button", name="Close")
    close.first.wait_for()
    rec.press(close.first)
    close.first.wait_for(state="detached")


def gist(rec, mod, name, thread, hold=GIST):
    """Scrolls the first lines of the answer of `name`, which carry its gist, to the middle of the
    page, as a user scrolls to read them, since its thread lies low beside its line, where the
    camera can't center them, then frames them and holds them until read once."""
    steps = mod.works[name]["steps"]
    text = [step["body"]["text"] for step in steps if "text" in step.get("body", {})][-1]
    answer = thread.get_by_text(text[:30]).first
    rec.page.evaluate("window.videoNudge(900)")
    answer.evaluate("(element) => element.scrollIntoView({ block: 'center', behavior: 'smooth' })")
    box, last = answer.bounding_box(), None
    # The page scrolls smoothly, so the box is where it comes to rest once it ends.
    while last is None or box["y"] != last["y"]:
        rec.wait(0.1)
        last, box = box, answer.bounding_box()
    rec.look({**box, "height": min(box["height"], GIST_HEIGHT)}, move=min(1.0, hold / 2))
    rec.wait(hold)


def comment_on(rec, target, text, below=170, pace=1.0):
    rec.look(beside(rec, target, below))
    rec.wait(0.25 * pace)
    rec.press(target)
    rec.wait(0.2 * pace)
    rec.type(text, KEY * pace)
    rec.wait(0.15 * pace)
    rec.page.keyboard.press("Enter")


def said(rec, mod, name, thread=None):
    """Plays the next step of `name`, which the thread shows, and glows it where `thread` is in
    view."""
    step = mod.step(name)
    assert step.get("post") in ("/messages", "/permissions"), step
    if thread is not None:
        rec.wait(0.15)
        rec.glow(last_said(thread))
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
    rec.look({"x": 0, "y": 0, "width": 560, "height": 160})
    rec.wait(NAME)
    rec.named = rec.on_beat()
    command = "/spot:up"
    for end in range(1, len(command) + 1):
        page.evaluate(show, f'{PROMPT}{command[:end]}<span class="caret"> </span>')
        rec.wait(0.06)
    rec.wait(0.2)
    page.evaluate(show, f'{PROMPT}{command}\n\n<span class="muted">✻ Running…</span>')
    rec.look({"x": 0, "y": 0, "width": 760, "height": 200})
    rec.wait(0.35)
    page.evaluate(show, f"{PROMPT}{command}\n\n{started()}")
    address = page.locator("#video-address")
    rec.look({"x": 0, "y": 0, "width": WIDTH, "height": address.bounding_box()["y"] + 40})
    rec.glow(address)
    rec.wait(0.7)
    rec.press(address)
    page.evaluate("window.videoNudge(600)")
    page.evaluate("window.videoLeave()")
    rec.look()
    rec.wait(0.3)


def point(rec, mod):
    """The README that Claude Code wrote opens as it reads, and its line 7 is pressed and commented
    on beside it."""
    page = rec.page
    rec.headline("point")
    open_in_tree(rec, "README.md")
    paragraph = page.get_by_text("Install tidy with pip:")
    paragraph.wait_for()
    comment_on(rec, paragraph, comment_text(mod, "python"))
    mod.sent("python")
    rec.wait(0.26)
    mod.step("python")
    thread = thread_on(page, "line 7")
    thread.wait_for()
    rec.look(paragraph, thread)
    dismiss(rec)
    rec.wait(0.2)
    said(rec, mod, "python", thread)
    rec.look(thread)
    rec.wait(1.5)


def talk(rec, mod):
    """Claude Code's choice card comes beside the line, and a press answers it."""
    page = rec.page
    rec.headline("talk")
    thread = thread_on(page, "line 7")
    said(rec, mod, "python")
    question = page.get_by_role("region", name="Claude Code's question")
    question.wait_for()
    mod.step("python")
    # The thread scrolls to its end as the card comes, so the camera finds the question after.
    rec.wait(0.25)
    choice = question.locator("label").filter(has_text="3.11 or later")
    rec.show_top(question.locator("legend"), choice)
    rec.glow(question)
    rec.look(question.locator("legend"), choice.locator(":scope > span > span").first)
    still = rec.now() + MOVE
    radio = choice.get_by_role("radio")
    rec.point_at(radio)
    rec.wait(max(still + CHOOSE - GLIDE - rec.now(), 0))
    rec.press(radio)
    rec.wait(0.2)
    rec.press(question.get_by_role("button", name="Send answer"))
    mod.sent("pick")
    rec.wait(0.06)
    mod.step("pick")
    rec.wait(0.5)
    said(rec, mod, "pick", thread)
    rec.look(last_said(thread))
    rec.wait(1.2)


def fixed(rec, mod):
    """Line 7 changes on the page, with no reload, and Claude Code says what it changed."""
    page = rec.page
    rec.headline("fixed")
    thread = thread_on(page, "line 7")
    mod.step("pick")
    line = page.get_by_text("tidy needs Python 3.11 or later", exact=False).first
    line.wait_for()
    rec.look(line, page.get_by_text("pip install tidy", exact=True))
    rec.glow(line)
    rec.wait(1.6)
    said(rec, mod, "pick", thread)
    rec.look(line, last_said(thread))
    rec.wait(1.8)


def no_wait(rec, mod):
    """While line 7's fix ends, a comment goes on another file and shows Doing at once, then one on
    line 18, which waits for the work on its file, each going on to Done."""
    page = rec.page
    rec.headline("no_wait")
    rec.look(page.get_by_role("tree"))
    open_in_tree(rec, "src/tidy/cli.py")
    line = page.get_by_role("button", name="Line 60", exact=True)
    line.wait_for()
    comment_on(rec, line, comment_text(mod, "read"), below=120, pace=BRISK)
    mod.sent("read")
    rec.wait(0.26)
    mod.step("read")
    thread = thread_on(page, "line 60")
    thread.wait_for()
    rec.look(line, thread)
    dismiss(rec)
    said(rec, mod, "read", thread)
    rec.wait(0.2)
    said(rec, mod, "read", thread)
    mod.step("read")
    gist(rec, mod, "read", thread, GLANCE)
    rec.look(page.get_by_role("tree"))
    open_in_tree(rec, "README.md")
    block = page.locator("pre").get_by_text("tidy notes.txt")
    comment_on(rec, block, comment_text(mod, "folder"), below=150, pace=BRISK)
    mod.sent("folder")
    folder = thread_on(page, "line 18")
    folder.wait_for()
    rec.look(row_of(page, "line 7"), folder)
    dismiss(rec)
    rec.wait(0.2)
    # Line 7's work ends, so that the comment on line 18 starts.
    mod.step("pick")
    rec.wait(0.25)
    mod.step("folder")
    rec.wait(0.25)
    said(rec, mod, "folder", folder)
    rec.wait(0.2)
    said(rec, mod, "folder", folder)
    mod.step("folder")
    gist(rec, mod, "folder", folder, GLANCE)


def diff(rec, mod):
    """The page switches to the pull request, a line of its diff is pressed and commented on, and
    Claude Code answers beside it."""
    page = rec.page
    rec.headline("diff")
    pr = page.get_by_role("radio", name="PR")
    rec.look(pr, page.get_by_role("tree"))
    rec.press(pr)
    # The tree lists the pull request's files alone once the page has them.
    tree_item(page, "design.md").wait_for(state="hidden")
    rec.wait(0.3)
    open_in_tree(rec, "src/tidy/cli.py")
    added = page.locator(
        '[data-gutter] > [data-column-number="7"][data-line-type="change-addition"]'
    )
    added.wait_for()
    rec.wait(0.2)
    comment_on(rec, added, comment_text(mod, "diff"), below=150)
    mod.sent("diff")
    rec.wait(0.26)
    mod.step("diff")
    thread = thread_on(page, "line 7 of the new side")
    thread.wait_for()
    rec.look(added, thread)
    dismiss(rec)
    said(rec, mod, "diff", thread)
    rec.wait(0.5)
    said(rec, mod, "diff", thread)
    mod.step("diff")
    gist(rec, mod, "diff", thread)


def html(rec):
    """docs/slides.html opens as the browser shows it, and Point finds the lines of what is
    pressed on its slide."""
    page = rec.page
    rec.headline("html")
    local = page.get_by_role("radio", name="Local")
    rec.look(local, page.get_by_role("tree"))
    rec.press(local)
    tree_item(page, "design.md").wait_for()
    rec.wait(0.3)
    open_in_tree(rec, "docs/slides.html")
    slide = page.frame_locator("iframe")
    slide.locator("h1").wait_for()
    rec.look()
    rec.press(slide.locator("h1"))
    page.keyboard.press("ArrowRight")
    rec.wait(0.15)
    page.keyboard.press("ArrowRight")
    rec.wait(0.15)
    rec.press(page.get_by_role("button", name="Point"))
    block = slide.locator("pre")
    rec.look(block)
    rec.point_at(block)
    rec.press(block)
    form = lane(page).get_by_role("textbox", name="Comment on lines 31-32")
    form.wait_for()
    rec.look(block, form)
    rec.glow(form)
    rec.wait(1.6)


def translate(rec):
    """A press of Translate turns docs/design.md from Japanese into English."""
    page = rec.page
    rec.headline("translate")
    rec.look(page.get_by_role("tree"))
    open_in_tree(rec, "docs/design.md")
    heading = page.get_by_role("heading", name="tidy の設計メモ")
    heading.wait_for()
    rec.look(heading, page.get_by_text("大きなファイルを扱う"))
    rec.wait(0.4)
    rec.press(page.get_by_role("button", name="Translate"))
    english = page.get_by_role("heading", name="Design notes for tidy")
    english.wait_for()
    rec.glow(english)
    rec.wait(1.8)


def closing(rec):
    """spot's name, its line, and the commands that install it lie over the whole frame, as Titles
    draws it."""
    rec.page.evaluate("document.getElementById('video-cursor').style.display = 'none'")
    rec.ending = rec.on_beat()
    rec.wait(HOLD)


def scenes(rec, mod):
    opening(rec, mod)
    point(rec, mod)
    talk(rec, mod)
    fixed(rec, mod)
    no_wait(rec, mod)
    diff(rec, mod)
    html(rec)
    translate(rec)
    closing(rec)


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
    (work / "bin").mkdir()
    (work / "bin" / "gh").write_text(GH)
    (work / "bin" / "gh").chmod(0o755)
    server = serve(project, work, sock)
    mod = Mod(sock, project, replies, work / "bin")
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
        drifted = view[2] * (1 + DRIFT * since)
        zoom = math.exp(math.log(before[2]) + (math.log(drifted) - math.log(before[2])) * p)
        return (before[0] + (view[0] - before[0]) * p, before[1] + (view[1] - before[1]) * p, zoom)


def font(name, size):
    return ImageFont.truetype(str(FONTS / f"{name}.otf"), size)


class Titles:
    def __init__(self, headlines, named, ending):
        self.headlines = [(named, START), *headlines]
        self.named = named
        self.ending = ending
        self.logo = font("InterDisplay-Bold", 120)
        self.line = font("Inter-Medium", 30)
        self.kind = font("Inter-SemiBold", 20)
        self.headline = font("InterDisplay-Bold", 48)
        self.mono = ImageFont.truetype(str(MONO), 26)

    def draw(self, frame, t):
        draw = ImageDraw.Draw(frame, "RGBA")
        draw.rectangle((0, HEIGHT - BAND, WIDTH, HEIGHT), fill=GROUND)
        if t >= self.ending:
            self.closing(frame, t - self.ending)
            return
        if t < self.named + 0.4:
            self.name(frame, t)
        shown = [(at, words) for at, words in self.headlines if at <= t]
        if shown:
            at, words = shown[-1]
            self.band(draw, words, t - at)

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
        draw.text((WIDTH / 2, y + 120), KIND, font=self.kind, fill=(*MUTED, a), anchor="ms")

    def band(self, draw, words, since):
        """The scene's headline, one large line at the bottom of the frame, rising in as the scene
        cuts in."""
        p = ease(since / 0.35)
        a = int(255 * p)
        y = HEIGHT - BAND / 2 + 17 + int(12 * (1 - p))
        width = draw.textlength(words, font=self.headline)
        left = (WIDTH - width) / 2
        draw.rounded_rectangle((left - 26, y - 34, left - 18, y + 2), radius=4, fill=(*PINK, a))
        draw.text((left, y), words, font=self.headline, fill=(*INK, a), anchor="ls")

    def closing(self, frame, since):
        """spot's name, its line, and the commands that install it fade in over the whole frame,
        and draw slowly closer as they're read."""
        p = ease(since / 0.6)
        layer = Image.new("RGBA", (WIDTH, HEIGHT), (*GROUND, 0))
        draw = ImageDraw.Draw(layer)
        a = int(255 * p)
        y = HEIGHT / 2 - 60
        draw.text((WIDTH / 2, y), LOGO, font=self.logo, fill=(*PINK, a), anchor="ms")
        draw.text((WIDTH / 2, y + 62), LINE, font=self.line, fill=(*INK, a), anchor="ms")
        box = (WIDTH / 2 - 360, y + 106, WIDTH / 2 + 360, y + 210)
        draw.rounded_rectangle(box, radius=12, fill=(36, 30, 35, a))
        for index, command in enumerate(INSTALL):
            draw.text(
                (box[0] + 32, y + 148 + 40 * index),
                command,
                font=self.mono,
                fill=(*MUTED, a),
                anchor="ls",
            )
        grow = 1 + 0.008 * since
        size = (int(WIDTH * grow), int(HEIGHT * grow))
        grown = layer.resize(size, Image.Resampling.BICUBIC)
        left, top = (size[0] - WIDTH) // 2, (size[1] - HEIGHT) // 2
        ground = Image.new("RGBA", (WIDTH, HEIGHT), (*GROUND, int(255 * p)))
        ground.alpha_composite(grown.crop((left, top, left + WIDTH, top + HEIGHT)))
        frame.paste(ground, (0, 0), ground)


def film(rec, out):
    camera = Camera(rec.shots)
    titles = Titles(rec.headlines, rec.named, rec.ending)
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


def encode(rec, work, out):
    length = rec.ended - rec.began
    # The whooshes peak on each cut: spot's name to the terminal, each scene, and the closing frame.
    cuts = [rec.named, *(at for at, _ in rec.headlines), rec.ending]
    sound = work / "sound.wav"
    # The build runs under the last two scenes, from the first of them to the closing frame.
    rising = rec.headlines[-2][0]
    sounds.write(sound, sounds.soundtrack(length, cuts, rec.ending, rising))
    frames = ["-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{WIDTH}x{HEIGHT}", "-r", str(FPS)]
    video = ["-pix_fmt", "yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "24"]
    audio = ["-c:a", "aac", "-b:a", "160k"]
    ffmpeg = subprocess.Popen(
        ["ffmpeg", "-y", "-loglevel", "error", *frames, "-i", "-", "-i", str(sound)]
        + ["-map", "0:v", "-map", "1:a", *video, *audio, "-t", f"{length:.2f}"]
        + ["-movflags", "+faststart", str(out)],
        stdin=subprocess.PIPE,
    )
    film(rec, ffmpeg.stdin)
    ffmpeg.stdin.close()
    if ffmpeg.wait() != 0:
        sys.exit("record.py: ffmpeg failed")
    shots = "\n".join(f"{at:6.2f}s {box} {move}" for at, box, move in rec.shots)
    (work / "shots.txt").write_text(shots + "\n")
    headlines = "\n".join(f"{at:6.2f}s {words}" for at, words in rec.headlines)
    opening = f"  0.00s spot's name\n{rec.named:6.2f}s /spot:up\n"
    (work / "headlines.txt").write_text(
        f"{opening}{headlines}\n{rec.ending:6.2f}s the closing frame\n{length:6.2f}s the end\n"
    )


def main(project, work, out):
    rec = record(project, work)
    length = rec.ended - rec.began
    print(f"{len(rec.times)} frames, {length:.1f}s, the closing frame at {rec.ending:.1f}s")
    encode(rec, work, out)


if __name__ == "__main__":
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    main(*(Path(arg).resolve() for arg in sys.argv[1:]))
