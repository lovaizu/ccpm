"""Records spot's walkthrough video: spot's page on the demo project, driven by headless Chromium.

It starts spot's server on the demo project, as demo.sh makes it, and stands in for spot's mod,
replaying the real replies of replies.json, which replies.ts got from Claude Code. It records each
frame that Chromium paints, and each sound that goes with what the scenes do, then encodes them
with the sound effects of sounds.py into an MP4.

    uv run --no-project --with playwright==1.65.3 python -I dev/spot/video/record.py \\
        <demo project> <sounds folder> <work folder> <video.mp4>
"""

import base64
import http.client
import json
import os
import re
import socket
import subprocess
import sys
import threading
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
PLUGIN = HERE.parent.parent.parent / "plugins" / "spot"
PORT = 7642
TOKEN = "WalkthroughVideo0spot0"
ADDRESS = f"http://127.0.0.1:{PORT}/"
# The video's size, the window's own, as Chromium paints its frames at the window's size in CSS
# pixels, so each pixel of the page is one of the video and its text stays sharp.
VIEWPORT = {"width": 1280, "height": 720}
FPS = 30
# The height of the band at the page's foot that holds each scene's caption, which the page lies
# above, so that no caption covers what the scene shows.
BAND = 64
# How each sound plays, by its file of sounds.py: where in the file it starts, in seconds, past the
# silence before it, and how loud, so clicks and typing come through without harshness, and the
# impact rings loudest.
SOUNDS = {
    "typing": (5.6, 0.5),
    "click": (0.15, 1.3),
    "pop": (0.15, 0.3),
    "chime": (0.0, 0.45),
    "whoosh": (0.0, 0.18),
    "impact": (0.0, 1.0),
}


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
((band) => {
  const style = document.createElement("style");
  style.textContent = `
    #video-cursor { position: fixed; z-index: 99999; pointer-events: none; width: 22px;
      height: 22px; left: -40px; top: -40px; transition: transform 80ms; }
    #video-cursor.down { transform: scale(0.85); }
    body { height: calc(100vh - ${band}px) !important; }
    #video-band { position: fixed; z-index: 99998; left: 0; right: 0; bottom: 0;
      height: ${band}px; display: flex; align-items: center; padding: 0 32px;
      background: #120e11; border-top: 1px solid #4f454c; }
    #video-caption { border-left: 4px solid #f574aa; padding-left: 14px; color: #ffffff;
      font: 700 26px/1.2 var(--font-sans); letter-spacing: -0.005em; opacity: 0;
      transition: opacity 250ms; }
    #video-end { position: fixed; inset: 0; z-index: 99997; display: flex; flex-direction: column;
      align-items: center; justify-content: center; gap: 18px; background: rgb(18 14 17 / 0.95);
      color: #f3e9ee; font-family: var(--font-sans); opacity: 0; transition: opacity 900ms; }
    #video-end h1 { font-size: 46px; font-weight: 700; letter-spacing: -0.01em; }
    #video-end p { font-size: 22px; color: #cdbec6; }
    #video-end code { font: 20px var(--font-mono); padding: 6px 14px; border-radius: 8px;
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
  addEventListener("mousedown", () => cursor.classList.add("down"), true);
  addEventListener("mouseup", () => cursor.classList.remove("down"), true);
  const strip = document.createElement("div");
  strip.id = "video-band";
  const caption = document.createElement("div");
  caption.id = "video-caption";
  strip.append(caption);
  document.body.append(strip);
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
    """Drives the page, and keeps each frame that Chromium paints with its time."""

    def __init__(self, page, frames):
        self.page = page
        self.frames = frames
        self.times = []
        self.sounds = []
        self.cdp = page.context.new_cdp_session(page)
        self.cdp.on("Page.screencastFrame", self.keep)

    def keep(self, frame):
        """Keeps a frame, and asks for the next."""
        path = self.frames / f"{len(self.times):05d}.jpg"
        path.write_bytes(base64.b64decode(frame["data"]))
        self.times.append((path, frame["metadata"]["timestamp"]))
        self.cdp.send("Page.screencastFrameAck", {"sessionId": frame["sessionId"]})

    def start(self):
        """Starts to keep frames."""
        size = {"maxWidth": VIEWPORT["width"], "maxHeight": VIEWPORT["height"]}
        self.cdp.send("Page.startScreencast", {"format": "jpeg", "quality": 92, **size})

    def stop(self):
        """Stops keeping frames, the last held until now, as a page at rest paints none."""
        self.cdp.send("Page.stopScreencast")
        self.ended = time.time()

    def now(self):
        """Gives the time since the first frame, in seconds."""
        return time.time() - self.times[0][1]

    def sound(self, name, length=None):
        """Plays the sound `name` from now, for `length` seconds where given, or whole."""
        self.sounds.append((name, self.now(), length))

    def wait(self, seconds):
        """Waits, letting frames come."""
        self.page.wait_for_timeout(int(seconds * 1000))

    def caption(self, text):
        """Shows `text` as the scene's caption, with a whoosh, or hides it where it's empty."""
        if text:
            self.sound("whoosh")
        self.page.evaluate(
            """(text) => { const c = document.getElementById("video-caption");
            if (text) c.textContent = text; c.style.opacity = text ? 1 : 0; }""",
            text,
        )

    def press(self, locator):
        """Moves the cursor to `locator`, then presses it."""
        locator.scroll_into_view_if_needed()
        box = locator.bounding_box()
        x, y = box["x"] + min(box["width"] / 2, 60), box["y"] + min(box["height"] / 2, 14)
        self.page.mouse.move(x, y, steps=12)
        self.wait(0.15)
        self.sound("click")
        self.page.mouse.click(x, y)

    def type(self, text):
        """Types `text`, as a person does, with the sound of the keys."""
        self.sound("typing", len(text) * 0.03)
        self.page.keyboard.type(text, delay=26)

    def send(self):
        """Presses Enter, as the comment or reply goes."""
        self.sound("click")
        self.page.keyboard.press("Enter")

    def video_frames(self, list_file):
        """Writes the list of frames, each held until the next, for ffmpeg's concat."""
        lines = ["ffconcat version 1.0"]
        for (path, at), (_, after) in zip(self.times, self.times[1:] + [(None, self.ended)]):
            lines.append(f"file '{path}'")
            lines.append(f"duration {after - at:.4f}")
        # The concat format takes the last file's duration only where the file comes again.
        lines.append(f"file '{self.times[-1][0]}'")
        list_file.write_text("\n".join(lines) + "\n")
        return self.ended - self.times[0][1]


def terminal(rec, url):
    """Scene 1: /spot:up typed in a terminal, and Claude Code's answer."""
    page = rec.page
    page.set_content(TERMINAL)
    rec.start()
    show = "(html) => { document.getElementById('screen').innerHTML = html; }"
    prompt = '<span class="muted">❯</span> '
    rec.wait(0.6)
    rec.sound("typing", len("/spot:up") * 0.1)
    for end in range(len("/spot:up") + 1):
        page.evaluate(show, f'{prompt}{"/spot:up"[:end]}<span class="caret"> </span>')
        rec.wait(0.09)
    rec.wait(0.5)
    rec.sound("click")
    page.evaluate(show, f'{prompt}/spot:up\n\n<span class="muted">✻ Running…</span>')
    rec.wait(0.8)
    page.evaluate(show, f"{prompt}/spot:up\n\n{answer_lines(url)}")
    rec.wait(1.5)


def open_page(rec, url):
    """Opens spot's page, as the user opens the address of the answer."""
    rec.sound("click")
    rec.page.goto(url)
    rec.page.evaluate(OVERLAY, BAND)
    rec.page.wait_for_selector("text=README.md")
    rec.wait(0.8)


def lane(page):
    """Gives the lane of threads."""
    return page.locator("#lane")


def comment_on(rec, target, text):
    """Presses `target`, writes `text` in the comment form, and sends it."""
    rec.press(target)
    rec.wait(0.3)
    rec.type(text)
    rec.wait(0.25)
    rec.send()


def point(rec, mod, replies, context):
    """Scene 2: a comment on the exact paragraph."""
    page = rec.page
    rec.caption("Point at the exact place")
    rec.press(page.get_by_role("treeitem", name=re.compile(r"^README\.md")))
    rec.wait(1.2)
    comment_on(rec, page.get_by_text("Install tidy with pip:"), comment_of(replies, "python"))
    first = mod.id_of(comment_of(replies, "python"))
    mod.session(True, context)
    mod.tell("/progress", id=first, progress="running")
    rec.wait(1.0)
    return first


def comment_of(replies, name):
    """Gives what the user wrote in the comment or reply `name` of replies.json."""
    return replies[name]["prompt"].split("\n\n", 1)[1]


def ask_away(rec, mod, replies, first, context):
    """Scene 3: two more comments without waiting, each with Claude Code's quick word."""
    page = rec.page
    rec.caption("Ask away — no waiting")
    ids = {}
    for name, target in (
        ("folder", page.locator("pre").get_by_text("tidy notes.txt")),
        ("tabs", page.get_by_text("Turns the tabs at the start")),
    ):
        comment_on(rec, target, comment_of(replies, name))
        ids[name] = mod.id_of(comment_of(replies, name))
        mod.tell("/progress", id=ids[name], progress="waiting")
        rec.wait(0.4)
        mod.tell("/interims", id=ids[name], interim=replies[name]["interim"])
        if name == "folder":
            mod.tell("/handoffs", id=first, handoff=replies["python"]["handoff"])
        rec.wait(0.9)
    for name in ("folder", "tabs"):
        mod.tell("/progress", id=ids[name], progress="running")
        rec.wait(0.4)
        mod.tell("/handoffs", id=ids[name], handoff=replies[name]["handoff"])
    mod.session(False, context)
    rec.wait(0.6)
    return ids


def never_miss(rec, mod, replies, first):
    """Scene 4: the first comment's answer comes while its card is folded."""
    page = rec.page
    rec.caption("Never miss an answer")
    rec.wait(0.6)
    mod.tell("/answers", id=first, answer=replies["python"]["answer"])
    rec.sound("pop")
    rec.wait(1.4)
    rec.press(lane(page).get_by_text(comment_of(replies, "python")).first)
    rec.wait(2.0)


def see_it_fixed(rec, mod, replies, project, context):
    """Scene 5: a reply, the fix on the page, and Resolve."""
    page = rec.page
    rec.caption("See it fixed, right there")
    rec.press(page.get_by_role("textbox", name=re.compile("Reply")))
    rec.type(comment_of(replies, "fix"))
    rec.send()
    reply = mod.id_of(comment_of(replies, "fix"))
    mod.session(True, context)
    mod.tell("/progress", id=reply, progress="running")
    rec.wait(1.6)
    (project / "README.md").write_text(replies["readme"])
    # Once the server has told the page, which shows the file again.
    rec.page.wait_for_selector("text=tidy needs Python 3.7 or later")
    rec.sound("chime")
    rec.wait(1.0)
    mod.tell("/answers", id=reply, answer=replies["fix"]["answer"])
    mod.session(False, context)
    rec.wait(2.0)
    rec.press(page.get_by_role("button", name="Resolve"))
    rec.wait(1.2)


def find_again(rec, mod, replies, ids):
    """Scene 6: another file, the tree's counts, and the lane's arrow to the next thread."""
    page = rec.page
    rec.caption("Find every thread again")
    rec.wait(0.6)
    for name, answer in (("folder", "folder"), ("tabs", "tabs")):
        mod.tell("/answers", id=ids[name], answer=replies[answer]["answer"])
    rec.sound("pop")
    tree = page.get_by_role("tree")
    rec.press(tree.get_by_role("treeitem", name=re.compile("^src")))
    rec.wait(0.4)
    rec.press(tree.get_by_role("treeitem", name=re.compile("^tidy")).last)
    rec.wait(0.4)
    rec.press(tree.get_by_role("treeitem", name=re.compile(r"^cli\.py")))
    rec.wait(1.4)
    rec.press(page.get_by_role("button", name=re.compile("Next thread")))
    rec.wait(2.2)


def little_things(rec):
    """Scene 7: the language, the scheme, and Compact conversation, in quick cuts."""
    page = rec.page
    rec.caption("And the little things")
    rec.press(page.get_by_role("button", name=re.compile("^Language")))
    rec.wait(0.8)
    scheme = page.get_by_role("button", name=re.compile("^(Scheme|配色)"))
    rec.press(scheme)
    rec.wait(0.7)
    rec.press(scheme)
    rec.wait(0.7)
    rec.press(page.get_by_role("button", name=re.compile("コンテキスト|Context")).first)
    rec.wait(0.5)
    rec.press(page.get_by_role("menuitem").first)
    rec.wait(0.9)


def message(rec):
    """Scene 8: the page dims under spot's message."""
    rec.caption("")
    # Off the controls, so that no tooltip shows over the message, and out of sight.
    rec.page.mouse.move(VIEWPORT["width"] / 2, VIEWPORT["height"] - 10, steps=8)
    rec.page.evaluate("document.getElementById('video-cursor').style.display = 'none'")
    rec.page.evaluate(
        """() => { const end = document.createElement("div"); end.id = "video-end";
        end.innerHTML = `<h1>Point at it. Talk it through. See it fixed.</h1>
          <p>spot — a Claude Code plugin</p><code>claude plugin install spot@ccpm</code>`;
        document.body.append(end); requestAnimationFrame(() => end.style.opacity = 1); }"""
    )
    rec.sound("impact")
    rec.wait(7.5)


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
    """Plays the video's scenes, as the storyboard has them, and gives when the message starts."""
    context = {"context": {"tokens": 41_800, "window": 200_000, "percent": 21}}
    url = f"{ADDRESS}#token={TOKEN}"
    terminal(rec, url)
    open_page(rec, url)
    print(f"point at {rec.now():.1f}s")
    first = point(rec, mod, replies, context)
    print(f"ask away at {rec.now():.1f}s")
    ids = ask_away(rec, mod, replies, first, context)
    print(f"never miss at {rec.now():.1f}s")
    never_miss(rec, mod, replies, first)
    print(f"see it fixed at {rec.now():.1f}s")
    see_it_fixed(rec, mod, replies, project, context)
    print(f"find again at {rec.now():.1f}s")
    find_again(rec, mod, replies, ids)
    print(f"little things at {rec.now():.1f}s")
    little_things(rec)
    started = rec.now()
    message(rec)
    return started


def record(project, work):
    """Records the frames of the video into `work`; gives the recorder and the message's time."""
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
            browser = playwright.chromium.launch()
            page = browser.new_page(viewport=VIEWPORT, color_scheme="dark", locale="en-US")
            rec = Recorder(page, work / "frames")
            started = scenes(rec, mod, replies, project)
            rec.stop()
            browser.close()
    finally:
        mod.running = False
        mod.call("POST", "/stop")
        server.wait(timeout=10)
    return rec, started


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
    parts.append(f"[quiet]{names}amix=inputs={len(rec.sounds) + 1}:normalize=0[sound]")
    return ";".join(parts)


def encode(rec, sounds, work, out):
    """Encodes the frames and each sound at its time into `out`."""
    length = rec.video_frames(work / "frames.txt")
    inputs = []
    for name, _, _ in rec.sounds:
        inputs += ["-i", str(sounds / f"{name}.mp3")]
    frames = ["-f", "concat", "-safe", "0", "-i", str(work / "frames.txt")]
    video = ["-vf", f"fps={FPS},format=yuv420p", "-c:v", "libx264", "-preset", "slow"]
    video += ["-crf", "26", "-tune", "stillimage"]
    audio = ["-c:a", "aac", "-b:a", "128k"]
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", *frames, *inputs]
        + ["-filter_complex", mix(rec, length), "-map", "0:v", "-map", "[sound]"]
        + [*video, *audio, "-t", f"{length:.2f}", "-movflags", "+faststart", str(out)],
        check=True,
    )
    log = "\n".join(f"{at:6.2f}s {name} {span or ''}" for name, at, span in rec.sounds)
    (work / "sounds.txt").write_text(log + "\n")


def main(project, sounds, work, out):
    """Records the video of `project` into `out`, with the sounds of `sounds`, working in `work`."""
    rec, started = record(project, work)
    print(f"message at {started:.1f}s of {rec.ended - rec.times[0][1]:.1f}s")
    encode(rec, sounds, work, out)


if __name__ == "__main__":
    if len(sys.argv) != 5:
        sys.exit(__doc__)
    main(*(Path(arg).resolve() for arg in sys.argv[1:]))
