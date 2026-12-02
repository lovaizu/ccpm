"""Records spot's walkthrough video: spot's page on the demo project, driven by headless Chromium.

It starts spot's server on the demo project, as demo.sh makes it, and stands in for spot's mod,
replaying the real replies of replies.json, which replies.ts got from Claude Code. It records each
frame that Chromium paints, and what each scene does: its chapter, where the camera looks, and
each sound. Then it films the frames as the camera moves, lays the chapters and captions over
them, and encodes them with the sound effects of sounds.py into an MP4.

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
import threading
import time
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
PLUGIN = HERE.parent.parent.parent / "plugins" / "spot"
PORT = 7642
TOKEN = "WalkthroughVideo0spot0"
ADDRESS = f"http://127.0.0.1:{PORT}/"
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
# How long a chapter's title stays over the page, in seconds, while the page waits.
CARD = 1.2
# The video's colors: the dark page's ground, its ink, its muted ink, and spot's pink.
GROUND, INK, MUTED, PINK = (18, 14, 17), (255, 255, 255), (205, 190, 198), (245, 116, 170)
FONTS = Path("/usr/share/fonts/opentype/inter")
# How each sound plays, by its file of sounds.py: where in the file it starts, in seconds, past the
# silence before it, and how loud, as each file comes at its own loudness: a press and the typing
# stay under the rest, and the impact rings loudest.
SOUNDS = {
    "intro": (0.11, 0.27),
    "typing": (0.0, 0.6),
    "click": (0.0, 0.18),
    "answer": (0.08, 1.3),
    "fixed": (0.3, 1.35),
    "whoosh": (0.24, 0.32),
    "riser": (0.0, 2.2),
    "impact": (0.15, 1.0),
}
# Each scene's title, and the words under it in the band, in the scenes' order.
TITLES = {
    "start": (
        "Start with /spot:up",
        "Run it in Claude Code, then open the address it gives.",
    ),
    "point": (
        "Point at the exact place",
        "Press a paragraph, a line, or a cell, and comment on it there.",
    ),
    "ask": (
        "Ask away — no waiting",
        "Comment on the next place while Claude Code is still at work.",
    ),
    "notice": (
        "Never miss an answer",
        "A pink dot marks each new answer, and a press opens it.",
    ),
    "fixed": (
        "See it fixed, right there",
        "Reply, and the file changes on the page as Claude Code edits it.",
    ),
    "find": (
        "Find every thread again",
        "The file tree counts each file's threads, and arrows lead to the next.",
    ),
    "little": (
        "And the little things",
        "English or Japanese, dark or light, and the context in one press.",
    ),
}
# How long the riser plays before the impact, so that the impact lands on its peak.
RISE = 1.75


class UnixConnection(http.client.HTTPConnection):
    """An HTTP connection over the Unix socket that spot's server hears its mod on."""

    def __init__(self, path):
        super().__init__("localhost")
        self.path = path

    def connect(self):
        self.sock = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
        self.sock.connect(self.path)


class Mod:
    """Stands in for spot's mod: runs the page's scripts, and tells the server what Claude Code
    did, as the video's scenes say when."""

    def __init__(self, sock, project):
        self.sock = sock
        self.project = project
        self.sent = {}
        self.running = True

    def call(self, method, path, body=None):
        """Sends `body`, as JSON, to `path` of the server's side for the mod."""
        connection = UnixConnection(self.sock)
        connection.request(method, path, None if body is None else json.dumps(body))
        answer = connection.getresponse().read()
        connection.close()
        return answer

    def tell(self, path, **body):
        """Tells the server of a prompt's progress, quick word, handoff, or answer."""
        self.call("POST", path, body)

    def session(self, busy, context):
        """Tells the server the session as the header shows it."""
        self.call("POST", "/session", {"isBusy": busy, "branch": "main", **context})

    def carry(self, command):
        """Carries out a command of the page, as spot's mod routes it."""
        name = command["command"]
        if name in ("comment", "reply"):
            self.sent[command["params"]["comment"]] = command["id"]
            return {"submitted": True}
        if name in ("compact", "clear"):
            time.sleep(1.5)
            return {"text": ""}
        script = PLUGIN / "scripts" / f"{name}.ts"
        ran = subprocess.run(
            ["bun", str(script)],
            input=json.dumps(command["params"]),
            capture_output=True,
            text=True,
            cwd=self.project,
            check=False,
        )
        return json.loads(ran.stdout) if ran.returncode == 0 else {"error": ran.stderr}

    def loop(self):
        """Takes the page's commands until the recording ends."""
        while self.running:
            try:
                commands = json.loads(self.call("GET", "/commands"))
            except OSError:
                commands = []
            for command in commands:
                result = self.carry(command)
                self.call("POST", "/results", {"id": command["id"], "result": result})
            time.sleep(0.1)

    def id_of(self, comment):
        """Gives the id of the comment or reply that the page sent with `comment`."""
        for _ in range(100):
            if comment in self.sent:
                return self.sent[comment]
            time.sleep(0.05)
        raise RuntimeError(f"the page never sent {comment!r}")


OVERLAY = """
(() => {
  const style = document.createElement("style");
  style.textContent = `
    #video-cursor { position: fixed; z-index: 99999; pointer-events: none; width: 22px;
      height: 22px; left: -40px; top: -40px; transition: transform 80ms; }
    #video-cursor.down { transform: scale(0.85); }
    .video-ripple { position: fixed; z-index: 99998; pointer-events: none; width: 40px;
      height: 40px; margin: -20px 0 0 -20px; border: 3px solid #f574aa; border-radius: 50%;
      animation: video-ripple 500ms ease-out forwards; }
    @keyframes video-ripple { from { transform: scale(0.2); opacity: 1; }
      to { transform: scale(1.4); opacity: 0; } }
    #video-end { position: fixed; inset: 0; z-index: 99997; display: flex; flex-direction: column;
      align-items: center; justify-content: center; gap: 22px; background: rgb(18 14 17 / 0.96);
      color: #f3e9ee; font-family: var(--font-sans); opacity: 0; transition: opacity 600ms; }
    #video-end h1 { font-size: 48px; font-weight: 800; letter-spacing: -0.02em; margin: 0;
      transform: scale(1.12); transition: transform 900ms cubic-bezier(.2,.8,.2,1); }
    #video-end.on h1 { transform: none; }
    #video-end h1 em { font-style: normal; color: #f574aa; }
    #video-end p { font-size: 22px; color: #cdbec6; margin: 0; }
    #video-end code { font: 20px var(--font-mono); padding: 8px 16px; border-radius: 8px;
      background: rgb(255 255 255 / 0.08); color: #f574aa; }`;
  document.head.append(style);
  const cursor = document.createElement("div");
  cursor.id = "video-cursor";
  cursor.innerHTML = `<svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 2l16 10-7
    1.5L9.5 21z" fill="#fff" stroke="#000" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
  document.body.append(cursor);
  addEventListener("mousemove", (e) => {
    cursor.style.left = `${e.clientX - 3}px`;
    cursor.style.top = `${e.clientY - 2}px`;
  }, true);
  addEventListener("mousedown", (e) => {
    cursor.classList.add("down");
    const ripple = document.createElement("div");
    ripple.className = "video-ripple";
    ripple.style.left = `${e.clientX}px`;
    ripple.style.top = `${e.clientY}px`;
    document.body.append(ripple);
    setTimeout(() => ripple.remove(), 600);
  }, true);
  addEventListener("mouseup", () => cursor.classList.remove("down"), true);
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

TERMINAL = """<!doctype html><html><head><style>
  body { margin: 0; height: 100vh; background: #241e23; color: #e3d8de;
    font: 17px/1.55 ui-monospace, "SF Mono", Menlo, Consolas, monospace; }
  .bar { height: 34px; background: #352e33; display: flex; align-items: center; gap: 8px;
    padding: 0 14px; }
  .bar i { width: 12px; height: 12px; border-radius: 50%; background: #4f454c; display: block; }
  pre { margin: 0; padding: 28px 36px; white-space: pre-wrap; font: inherit; }
  .muted { color: #b0a1aa; } .dot { color: #f574aa; } .caret { background: #e3d8de; }
</style></head><body><div class="bar"><i></i><i></i><i></i></div><pre id="screen"></pre>
</body></html>"""


def answer_lines(url):
    """Gives Claude Code's answer to /spot:up outside a sandbox, as spot's README shows it."""
    said = f"Claude judged that this session runs outside a Docker Sandbox (sbx). Open {url}"
    return (
        '<span class="dot">●</span> spot - start (MCP)(isInsideSbx: false)\n'
        f'<span class="muted">  ⎿  {said}</span>\n\n'
        f'<span class="dot">●</span> {said}\n'
    )


class Recorder:
    """Drives the page, and keeps each frame that Chromium paints with its time, and what the
    scenes do: the chapters, where the camera looks, and the sounds."""

    def __init__(self, page, frames):
        self.page = page
        self.frames = frames
        self.times = []
        self.sounds = []
        self.chapters = []
        self.shots = []
        self.cdp = page.context.new_cdp_session(page)
        self.cdp.on("Page.screencastFrame", self.keep)

    def keep(self, frame):
        """Keeps a frame, and asks for the next."""
        path = self.frames / f"{len(self.times):05d}.jpg"
        path.write_bytes(base64.b64decode(frame["data"]))
        self.times.append((path, frame["metadata"]["timestamp"]))
        self.cdp.send("Page.screencastFrameAck", {"sessionId": frame["sessionId"]})

    def start(self):
        """Starts to keep frames, at the size that Chromium paints them."""
        size = {"maxWidth": VIEWPORT["width"] * SCALE, "maxHeight": VIEWPORT["height"] * SCALE}
        self.cdp.send("Page.startScreencast", {"format": "jpeg", "quality": 90, **size})
        self.began = time.time()

    def stop(self):
        """Stops keeping frames, the last held until now, as a page at rest paints none."""
        self.cdp.send("Page.stopScreencast")
        self.ended = time.time()

    def now(self):
        """Gives the time since the recording started, in seconds."""
        return time.time() - self.began

    def sound(self, name, length=None, at=None):
        """Plays the sound `name` from now, or from `at`, for `length` seconds where given."""
        self.sounds.append((name, self.now() if at is None else at, length))

    def wait(self, seconds):
        """Waits, letting frames come."""
        self.page.wait_for_timeout(int(seconds * 1000))

    def chapter(self, title, words):
        """Starts a chapter: its title over the page, then in the band with `words` under it,
        while the page waits."""
        self.chapters.append((self.now(), title, words))
        self.sound("whoosh")
        self.wait(CARD)

    def look(self, *targets):
        """Moves the camera to what `targets` cover, locators or boxes, or to the whole page
        where none is given."""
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
            self.shots.append((self.now(), None))
            return
        left = min(b["x"] for b in boxes)
        top = min(b["y"] for b in boxes)
        right = max(b["x"] + b["width"] for b in boxes)
        bottom = max(b["y"] + b["height"] for b in boxes)
        self.shots.append((self.now(), (left, top, right - left, bottom - top)))

    def press(self, locator):
        """Moves the cursor to `locator`, then presses it."""
        self.page.evaluate("window.videoNudge && window.videoNudge(900)")
        locator.scroll_into_view_if_needed()
        self.wait(0.3)
        box = locator.bounding_box()
        x, y = box["x"] + min(box["width"] / 2, 60), box["y"] + min(box["height"] / 2, 14)
        self.page.mouse.move(x, y, steps=14)
        self.wait(0.15)
        self.sound("click")
        self.page.mouse.click(x, y)

    def type(self, text):
        """Types `text`, as a person does, with the sound of the keys."""
        self.sound("typing", len(text) * 0.04)
        self.page.keyboard.type(text, delay=38)

    def send(self):
        """Presses Enter, as the comment or reply goes."""
        self.sound("click")
        self.page.keyboard.press("Enter")


def terminal(rec, url):
    """The opening, then /spot:up typed in a terminal, and Claude Code's answer."""
    page = rec.page
    page.set_content(TERMINAL)
    rec.start()
    rec.sound("intro", 3.0)
    rec.wait(2.6)
    rec.chapter(*TITLES["start"])
    show = "(html) => { document.getElementById('screen').innerHTML = html; }"
    prompt = '<span class="muted">❯</span> '
    rec.look({"x": 0, "y": 0, "width": 560, "height": 160})
    rec.wait(MOVE)
    rec.sound("typing", len("/spot:up") * 0.1)
    for end in range(len("/spot:up") + 1):
        page.evaluate(show, f'{prompt}{"/spot:up"[:end]}<span class="caret"> </span>')
        rec.wait(0.09)
    rec.wait(0.4)
    rec.sound("click")
    page.evaluate(show, f'{prompt}/spot:up\n\n<span class="muted">✻ Running…</span>')
    rec.wait(0.8)
    page.evaluate(show, f"{prompt}/spot:up\n\n{answer_lines(url)}")
    rec.look({"x": 0, "y": 0, "width": WIDTH, "height": 300})
    rec.wait(1.8)


def open_page(rec, url):
    """Opens spot's page, as the user opens the address of the answer, and shows it whole."""
    rec.sound("click")
    rec.page.goto(url)
    rec.page.evaluate(OVERLAY)
    rec.page.wait_for_selector("text=README.md")
    rec.look()
    rec.wait(1.0)


def lane(page):
    """Gives the lane of threads."""
    return page.locator("#lane")


def beside(page, target, below=170):
    """Gives the box from `target` across to the lane's right edge, with room under it for the
    comment form or the thread that opens there. It brings `target` into view first, and waits
    while the page scrolls smoothly, so that the box is where `target` comes to rest."""
    page.evaluate("window.videoNudge(900)")
    target.scroll_into_view_if_needed()
    page.wait_for_timeout(700)
    box, side = target.bounding_box(), lane(page).bounding_box()
    right = side["x"] + side["width"]
    return {
        "x": box["x"] - 16,
        "y": box["y"] - 40,
        "width": right - box["x"] + 16,
        "height": box["height"] + 40 + below,
    }


def comment_on(rec, target, text):
    """Presses `target`, writes `text` in the comment form, and sends it, the camera on both."""
    rec.look(beside(rec.page, target))
    rec.wait(MOVE)
    rec.press(target)
    rec.wait(0.3)
    rec.type(text)
    rec.wait(0.35)
    rec.send()


def comment_of(replies, name):
    """Gives what the user wrote in the comment or reply `name` of replies.json."""
    return replies[name]["prompt"].split("\n\n", 1)[1]


def point(rec, mod, replies, context):
    """A comment on the exact paragraph."""
    page = rec.page
    rec.chapter(*TITLES["point"])
    rec.press(page.get_by_role("treeitem", name=re.compile(r"^README\.md")))
    rec.wait(1.2)
    comment_on(rec, page.get_by_text("Install tidy with pip:"), comment_of(replies, "python"))
    first = mod.id_of(comment_of(replies, "python"))
    mod.session(True, context)
    mod.tell("/progress", id=first, progress="running")
    rec.wait(1.4)
    return first


def ask_away(rec, mod, replies, first, context):
    """Two more comments without waiting, each with Claude Code's quick word."""
    page = rec.page
    rec.chapter(*TITLES["ask"])
    ids = {}
    for name, target in (
        ("folder", page.locator("pre").get_by_text("tidy notes.txt")),
        ("tabs", page.get_by_text("Turns the tabs at the start")),
    ):
        comment_on(rec, target, comment_of(replies, name))
        ids[name] = mod.id_of(comment_of(replies, name))
        mod.tell("/progress", id=ids[name], progress="waiting")
        rec.look(beside(page, target, below=260))
        rec.wait(0.5)
        mod.tell("/interims", id=ids[name], interim=replies[name]["interim"])
        if name == "folder":
            mod.tell("/handoffs", id=first, handoff=replies["python"]["handoff"])
        rec.wait(1.3)
    for name in ("folder", "tabs"):
        mod.tell("/progress", id=ids[name], progress="running")
        rec.wait(0.4)
        mod.tell("/handoffs", id=ids[name], handoff=replies[name]["handoff"])
    mod.session(False, context)
    rec.wait(0.8)
    return ids


def never_miss(rec, mod, replies, first):
    """The first comment's answer comes while its card is folded."""
    page = rec.page
    rec.chapter(*TITLES["notice"])
    paragraph = page.get_by_text("Install tidy with pip:")
    rec.look(beside(page, paragraph, below=60))
    rec.wait(MOVE)
    mod.tell("/answers", id=first, answer=replies["python"]["answer"])
    rec.sound("answer")
    rec.wait(1.3)
    rec.press(lane(page).get_by_text(comment_of(replies, "python")).first)
    rec.wait(0.5)
    rec.look(beside(page, paragraph, below=330))
    rec.wait(2.2)


def see_it_fixed(rec, mod, replies, project, context):
    """A reply, the fix on the page, and Resolve."""
    page = rec.page
    rec.chapter(*TITLES["fixed"])
    field = page.get_by_role("textbox", name=re.compile("Reply"))
    page.evaluate("window.videoNudge(900)")
    field.scroll_into_view_if_needed()
    rec.wait(0.7)
    rec.look(field)
    rec.wait(MOVE)
    rec.press(field)
    rec.type(comment_of(replies, "fix"))
    rec.send()
    reply = mod.id_of(comment_of(replies, "fix"))
    mod.session(True, context)
    mod.tell("/progress", id=reply, progress="running")
    rec.wait(1.4)
    (project / "README.md").write_text(replies["readme"])
    # Once the server has told the page, which shows the file again.
    line = page.get_by_text("tidy needs Python 3.7 or later").first
    line.wait_for()
    rec.sound("fixed")
    rec.look(beside(page, line, below=90))
    rec.wait(1.4)
    mod.tell("/answers", id=reply, answer=replies["fix"]["answer"])
    mod.session(False, context)
    rec.sound("answer")
    rec.wait(2.0)
    resolve = page.get_by_role("button", name="Resolve")
    rec.look(resolve, line)
    rec.wait(MOVE)
    rec.press(resolve)
    rec.wait(1.4)


def find_again(rec, mod, replies, ids):
    """Another file, the tree's counts, and the lane's arrow to the next thread."""
    page = rec.page
    rec.chapter(*TITLES["find"])
    rec.look()
    for name in ("folder", "tabs"):
        mod.tell("/answers", id=ids[name], answer=replies[name]["answer"])
    tree = page.get_by_role("tree")
    rec.look(tree)
    rec.wait(MOVE)
    rec.press(tree.get_by_role("treeitem", name=re.compile("^src")))
    rec.wait(0.4)
    rec.press(tree.get_by_role("treeitem", name=re.compile("^tidy")).last)
    rec.wait(0.4)
    rec.press(tree.get_by_role("treeitem", name=re.compile(r"^cli\.py")))
    rec.wait(0.6)
    rec.look()
    rec.wait(1.0)
    rec.press(page.get_by_role("button", name=re.compile("Next thread")))
    rec.wait(0.6)
    rec.look(lane(page))
    rec.wait(1.8)


def little_things(rec):
    """The language, the scheme, and Compact conversation, in quick cuts."""
    page = rec.page
    rec.chapter(*TITLES["little"])
    header = page.locator("header")
    box = header.bounding_box()
    rec.look(
        {
            "x": box["x"] + box["width"] * 0.55,
            "y": box["y"],
            "width": box["width"] * 0.45,
            "height": 240,
        }
    )
    rec.wait(MOVE)
    rec.press(page.get_by_role("button", name=re.compile("^Language")))
    rec.wait(0.9)
    scheme = page.get_by_role("button", name=re.compile("^(Scheme|配色)"))
    rec.press(scheme)
    rec.wait(0.8)
    rec.press(scheme)
    rec.wait(0.8)
    rec.press(page.get_by_role("button", name=re.compile("コンテキスト|Context")).first)
    rec.wait(0.6)
    rec.press(page.get_by_role("menuitem").first)
    rec.sound("riser")
    rec.wait(0.4)
    rec.look()
    rec.wait(RISE - 0.4)


def message(rec):
    """The page dims under spot's message."""
    # Off the controls, so that no tooltip shows over the message, and out of sight.
    rec.page.mouse.move(VIEWPORT["width"] / 2, VIEWPORT["height"] - 10, steps=4)
    rec.page.evaluate("document.getElementById('video-cursor').style.display = 'none'")
    rec.page.evaluate(
        """() => { const end = document.createElement("div"); end.id = "video-end";
        end.innerHTML = `<h1>Point at it. Talk it through. <em>See it fixed.</em></h1>
          <p>spot — a Claude Code plugin</p><code>claude plugin install spot@ccpm</code>`;
        document.body.append(end);
        requestAnimationFrame(() => { end.style.opacity = 1; end.classList.add("on"); }); }"""
    )
    rec.sound("impact")
    rec.wait(6.5)


def seed(mod, replies):
    """Puts the thread on src/tidy/cli.py, answered, before the video starts."""
    step = replies["read"]
    params = {"path": "src/tidy/cli.py", **step["lines"], "comment": comment_of(replies, "read")}
    body = json.dumps({"command": "comment", "params": params})
    connection = http.client.HTTPConnection("127.0.0.1", PORT)
    headers = {
        "X-Spot-Token": TOKEN,
        "Origin": ADDRESS.rstrip("/"),
        "Content-Type": "application/json",
    }
    connection.request("POST", "/api/commands", body, headers)
    connection.getresponse().read()
    sent = mod.id_of(comment_of(replies, "read"))
    mod.tell("/handoffs", id=sent, handoff=step["handoff"])
    mod.tell("/answers", id=sent, answer=step["answer"])


def scenes(rec, mod, replies, project):
    """Plays the video's scenes, as the storyboard has them."""
    context = {"context": {"tokens": 41_800, "window": 200_000, "percent": 21}}
    url = f"{ADDRESS}#token={TOKEN}"
    terminal(rec, url)
    open_page(rec, url)
    first = point(rec, mod, replies, context)
    ids = ask_away(rec, mod, replies, first, context)
    never_miss(rec, mod, replies, first)
    see_it_fixed(rec, mod, replies, project, context)
    find_again(rec, mod, replies, ids)
    little_things(rec)
    rec.ending = rec.now()
    message(rec)


def record(project, work):
    """Records the frames of the video into `work`, and gives the recorder."""
    replies = json.loads((HERE / "replies.json").read_text())
    sock = "/tmp/spot-video.sock"
    env = {
        "SPOT_TOKEN": TOKEN,
        "SPOT_ADDRESS": "127.0.0.1",
        "SPOT_PORT": str(PORT),
        "SPOT_SOCKET": sock,
        "SPOT_DATA": str(work / "data"),
    }
    (work / "data").mkdir(parents=True)
    (work / "frames").mkdir()
    server = subprocess.Popen(
        ["bun", str(PLUGIN / "server" / "index.ts")],
        cwd=project,
        env={**os.environ, **env},
        stdout=subprocess.PIPE,
    )
    server.stdout.readline()
    mod = Mod(sock, project)
    thread = threading.Thread(target=mod.loop, daemon=True)
    thread.start()
    try:
        mod.session(False, {"context": {"tokens": 41_800, "window": 200_000, "percent": 21}})
        seed(mod, replies)
        with sync_playwright() as playwright:
            # Chromium paints the screencast at the device scale only when its flag sets it.
            browser = playwright.chromium.launch(args=[f"--force-device-scale-factor={SCALE}"])
            page = browser.new_page(
                viewport=VIEWPORT, device_scale_factor=SCALE, color_scheme="dark", locale="en-US"
            )
            rec = Recorder(page, work / "frames")
            scenes(rec, mod, replies, project)
            rec.stop()
            browser.close()
    finally:
        mod.running = False
        mod.call("POST", "/stop")
        server.wait(timeout=10)
    return rec


def ease(x):
    """Eases a move's progress `x`, from 0 to 1, in and out."""
    x = min(max(x, 0.0), 1.0)
    return 4 * x**3 if x < 0.5 else 1 - (-2 * x + 2) ** 3 / 2


class Camera:
    """Where the camera looks at each time: a center on the page and a zoom, moving from one shot
    to the next with an ease."""

    def __init__(self, shots):
        self.views = [(0.0, self.view(None))] + [(at, self.view(box)) for at, box in shots]

    @staticmethod
    def view(box):
        """Gives the center and zoom that frame `box` with a margin, or the whole page."""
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
        """Gives the view at time `t`."""
        start, view = self.views[0]
        before = view
        for at, next_view in self.views[1:]:
            if at > t:
                break
            before, start, view = self.position(before, view, at - start), at, next_view
        return self.position(before, view, t - start)

    @staticmethod
    def position(before, view, since):
        """Gives where the camera is `since` seconds into its move from `before` to `view`."""
        p = ease(since / MOVE)
        zoom = math.exp(math.log(before[2]) + (math.log(view[2]) - math.log(before[2])) * p)
        return (before[0] + (view[0] - before[0]) * p, before[1] + (view[1] - before[1]) * p, zoom)


def font(name, size):
    """Gives Inter's face `name` at `size`."""
    return ImageFont.truetype(str(FONTS / f"{name}.otf"), size)


class Titles:
    """Draws the opening, each chapter's title over the page, and its caption in the band."""

    def __init__(self, chapters, ending):
        self.chapters = chapters
        self.ending = ending
        self.step = font("Inter-SemiBold", 20)
        self.big = font("InterDisplay-Bold", 60)
        self.title = font("Inter-Bold", 28)
        self.words = font("Inter-Regular", 19)
        self.logo = font("InterDisplay-Bold", 120)
        self.tagline = font("Inter-Medium", 28)

    def draw(self, frame, t):
        """Draws what shows at time `t` on `frame`, the whole video's picture."""
        if t < self.chapters[0][0]:
            self.opening(frame, t)
            return
        draw = ImageDraw.Draw(frame, "RGBA")
        draw.rectangle((0, HEIGHT - BAND, WIDTH, HEIGHT), fill=GROUND)
        if t >= self.ending:
            return
        draw.line((0, HEIGHT - BAND, WIDTH, HEIGHT - BAND), fill=(79, 69, 76), width=1)
        index = max(i for i, (at, _, _) in enumerate(self.chapters) if at <= t)
        at, title, words = self.chapters[index]
        since = t - at
        if since < CARD:
            self.card(frame, index, title, since)
        self.caption(draw, index, title, words, since - CARD + 0.3)

    def opening(self, frame, t):
        """Draws spot's name and what it does, fading in and out."""
        alpha = min(1.0, t / 0.5, (self.chapters[0][0] - t) / 0.4)
        draw = ImageDraw.Draw(frame, "RGBA")
        draw.rectangle((0, 0, WIDTH, HEIGHT), fill=GROUND)
        lift = int(12 * (1 - ease(t / 0.8)))
        a = int(255 * max(alpha, 0))
        draw.text((WIDTH / 2, 300 + lift), "spot", font=self.logo, fill=(*PINK, a), anchor="ms")
        line = "Comment on any line. Claude Code takes it from there."
        draw.text((WIDTH / 2, 370 + lift), line, font=self.tagline, fill=(*INK, a), anchor="ms")
        draw.text(
            (WIDTH / 2, 420 + lift),
            "A Claude Code plugin",
            font=self.step,
            fill=(*MUTED, a),
            anchor="ms",
        )

    def card(self, frame, index, title, since):
        """Draws the chapter's title over the dimmed page."""
        alpha = min(1.0, since / 0.25, (CARD - since) / 0.3)
        draw = ImageDraw.Draw(frame, "RGBA")
        draw.rectangle((0, 0, WIDTH, HEIGHT - BAND), fill=(*GROUND, int(225 * alpha)))
        a = int(255 * alpha)
        mid = (HEIGHT - BAND) / 2
        rise = int(16 * (1 - ease(since / 0.5)))
        step = f"{index + 1:02d} / {len(self.chapters):02d}"
        draw.text((WIDTH / 2, mid - 34 + rise), step, font=self.step, fill=(*PINK, a), anchor="ms")
        draw.text((WIDTH / 2, mid + 34 + rise), title, font=self.big, fill=(*INK, a), anchor="ms")

    def caption(self, draw, index, title, words, since):
        """Draws the chapter's number, title, and words in the band, sliding in."""
        if since <= 0:
            return
        p = ease(since / 0.4)
        a = int(255 * p)
        shift = int(14 * (1 - p))
        top = HEIGHT - BAND
        draw.rounded_rectangle((32, top + 30, 76, top + 74), radius=10, fill=(*PINK, a))
        draw.text((54, top + 53), f"{index + 1}", font=self.title, fill=(*GROUND, a), anchor="mm")
        draw.text((100 + shift, top + 44), title, font=self.title, fill=(*INK, a), anchor="ls")
        draw.text((100 + shift, top + 76), words, font=self.words, fill=(*MUTED, a), anchor="ls")


def film(rec, out):
    """Films the frames of `rec` as its camera moves, with the titles, and writes them to `out`,
    a pipe of raw RGB frames."""
    camera = Camera(rec.shots)
    titles = Titles(rec.chapters, rec.ending)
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
    """Gives the filter that lays each sound of `rec` at its time, over silence as long as the
    video, as inputs from 1 on, one for each sound, in their order."""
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
    """Films the frames, and encodes them with each sound at its time into `out`."""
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
    shots = "\n".join(f"{at:6.2f}s {box}" for at, box in rec.shots)
    (work / "shots.txt").write_text(shots + "\n")
    frames = "".join(f"{at - rec.began:7.3f}s {path.name}\n" for path, at in rec.times)
    (work / "frames.txt").write_text(frames)


def main(project, sounds, work, out):
    """Records the video of `project` into `out`, with the sounds of `sounds`, working in `work`."""
    rec = record(project, work)
    length = rec.ended - rec.began
    print(f"{len(rec.times)} frames, {length:.1f}s, the message at {rec.ending:.1f}s")
    encode(rec, sounds, work, out)


if __name__ == "__main__":
    if len(sys.argv) != 5:
        sys.exit(__doc__)
    main(*(Path(arg).resolve() for arg in sys.argv[1:]))
