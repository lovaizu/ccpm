import { beforeEach, expect, test } from "bun:test";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { htmlAddressOf } from "../../../../../../plugins/spot/contract/reads";
import { Refusal } from "../../../../../../plugins/spot/server/domain/refusal";
import { type PageDomain, pageHandler } from "../../../../../../plugins/spot/server/handlers/page";
import { Stream } from "../../../../../../plugins/spot/server/handlers/stream";
import { newFolder } from "../../folders";
import { aStringMatching } from "../../matchers";

const TOKEN = "AAAAAAAAAAAAAAAAAAAAAA";
const HOST = "127.0.0.1:4100";
const PAGE = `http://${HOST}`;

let calls: unknown[][];
let timeouts: number[];
beforeEach(() => {
  calls = [];
  timeouts = [];
});

function called(name: string, ...args: unknown[]): void {
  calls.push([name, ...args]);
}

function domainWith(more: Partial<PageDomain> = {}): PageDomain {
  return {
    threads: {
      shown: () => [],
      view: () => ({ seen: [] }),
      keepView: (view) => called("keepView", view),
      take: (command) => {
        called("take", command);
        return { id: "held", command: "clear", params: {} };
      },
      working: (id) => {
        called("working", id);
        return ["w1"];
      },
      resolve: (id) => {
        called("resolve", id);
        return { working: ["w1"], requests: ["p1"] };
      },
      endPermission: (...args) => called("endPermission", ...args),
    },
    session: {
      shown: () => ({ isBusy: false, branch: "main" }),
    },
    commands: { hold: (command) => called("hold", command) },
    permissions: { settle: (...args) => called("settle", ...args) },
    files: {
      tree: async () => ({ paths: ["a.md"] }),
      lines: async (path) => ({ lines: [path] }),
      image: async (path) => ({ body: new TextEncoder().encode(path), type: "image/png" }),
      shownFile: async (path, folder) => ({
        body: new TextEncoder().encode(`${folder}|${path}`),
        type: "text/css",
      }),
    },
    diffs: {
      pullRequest: async () => ({ base: "abc", paths: [] }),
      diff: async (base, path) => ({ diff: `${base} ${path}`, sides: null }),
    },
    settings: {
      preferences: () => ({ language: "ja" }),
      change: (change) => {
        called("change", change);
        return { language: "en" };
      },
      keys: () => ({ submit: ["enter"], newline: [] }),
    },
    ...more,
  };
}

function handler(domain = domainWith(), dist = newFolder()) {
  const answer = pageHandler(domain, {
    expected: { host: HOST, token: TOKEN },
    stream: new Stream(),
    version: "1.2.3",
    dist,
  });
  return (path: string, init: RequestInit = {}) => {
    const headers = { Host: HOST, Origin: PAGE, "X-Spot-Token": TOKEN, ...init.headers };
    return answer(new Request(`${PAGE}${path}`, { ...init, headers }), {
      timeout: (_request, seconds) => timeouts.push(seconds),
    });
  };
}

async function answerOf(response: Response) {
  return { status: response.status, text: await response.text() };
}

const ID = "2a3a4134-3756-4e58-affd-083f7b3fa585";
const body = (value: unknown) => JSON.stringify(value);

test.each([
  ["/api/tree", { paths: ["a.md"] }],
  ["/api/file?path=a%20b.md", { lines: ["a b.md"] }],
  ["/api/keys", { submit: ["enter"], newline: [] }],
  ["/api/pull-request", { base: "abc", paths: [] }],
  ["/api/diff?base=abc&path=a.md", { diff: "abc a.md", sides: null }],
])("Given the page, when it asks %s, then it gets what Domain gives", async (path, expected) => {
  const response = await handler()(path);
  expect([response.status, await response.json()]).toEqual([200, expected]);
});

test.each([
  ["/api/file", { lines: [""] }],
  ["/api/diff", { diff: " ", sides: null }],
])(
  "Given no path or base in the query, when the page asks %s, then Domain is asked with empty ones",
  async (path, expected) => {
    expect(await (await handler()(path)).json()).toEqual(expected);
  },
);

test("Given Domain that refuses a read, when the page asks, then it gets the refusal's status and words", async () => {
  const files = {
    ...domainWith().files,
    tree: () => Promise.reject(new Refusal("failed", "no")),
  };
  expect(await answerOf(await handler(domainWith({ files }))("/api/tree"))).toEqual({
    status: 502,
    text: "spot: no",
  });
});

test("Given an unknown command, when the page sends it, then it is refused with 400 and nothing is held", async () => {
  const response = await handler()("/api/commands", {
    method: "POST",
    body: body({ id: ID, command: "tree", params: {} }),
  });
  expect([response.status, calls]).toEqual([400, []]);
});

test("Given a command that isn't JSON, when the page sends it, then it is refused with 400, naming JSON", async () => {
  const response = await handler()("/api/commands", { method: "POST", body: "{" });
  expect(await answerOf(response)).toEqual({ status: 400, text: "spot: a command must be JSON" });
});

test.each([
  ["comment", { comment: "Why?" }],
  ["reply", { thread: "t", comment: "And?" }],
  ["again", { exchange: "t" }],
])(
  "Given a %s, when the page sends it, then the review takes it, what it gives is held for the mod, and the page gets 202 with its id",
  async (command, params) => {
    const response = await handler()("/api/commands", {
      method: "POST",
      body: body({ id: ID, command, params }),
    });
    expect([await answerOf(response), calls]).toEqual([
      { status: 202, text: '{"id":"held"}' },
      [
        ["take", { id: ID, command, params }],
        ["hold", { id: "held", command: "clear", params: {} }],
      ],
    ]);
  },
);

test("Given a command that no thread takes, when the page sends it, then it is held as it came", async () => {
  const sent = { id: ID, command: "compact", params: {} };
  const response = await handler()("/api/commands", { method: "POST", body: body(sent) });
  expect([response.status, calls]).toEqual([202, [["hold", sent]]]);
});

test("US3. Given a decision on a card, when the page sends it, then the card ends, the wait is settled, and the page gets 202", async () => {
  const response = await handler()("/api/permissions", {
    method: "POST",
    body: body({ id: ID, request: "p1", decision: "allow" }),
  });
  expect([response.status, calls]).toEqual([
    202,
    [
      ["endPermission", ID, "p1", "allow"],
      ["settle", "p1", "allow"],
    ],
  ]);
});

test("US3. Given a thread with a running work, when the page stops it, then the stop is held and the page gets 202", async () => {
  const response = await handler()("/api/threads/t%201/stop", { method: "POST" });
  expect([response.status, calls]).toEqual([
    202,
    [
      ["working", "t 1"],
      ["hold", { id: "t 1", command: "stop", params: { exchanges: ["w1"] } }],
    ],
  ]);
});

test("Given a thread with no work, when the page stops it, then it is refused with 409 and nothing is held", async () => {
  const threads = { ...domainWith().threads, working: () => [] };
  const response = await handler(domainWith({ threads }))("/api/threads/t/stop", {
    method: "POST",
  });
  expect([await answerOf(response), calls]).toEqual([
    { status: 409, text: "spot: no work of Claude Code's runs in the thread" },
    [],
  ]);
});

test("Given a thread with a running work and an open card, when the page resolves it, then the stop is held, the wait is settled, and the page gets 204", async () => {
  const response = await handler()("/api/threads/t%201", { method: "DELETE" });
  expect([response.status, calls]).toEqual([
    204,
    [
      ["resolve", "t 1"],
      ["hold", { id: "t 1", command: "stop", params: { exchanges: ["w1"] } }],
      ["settle", "p1"],
    ],
  ]);
});

test("Given a thread with no work and no card, when the page resolves it, then nothing is held or settled", async () => {
  const threads = { ...domainWith().threads, resolve: () => ({ working: [], requests: [] }) };
  const response = await handler(domainWith({ threads }))("/api/threads/t", { method: "DELETE" });
  expect([response.status, calls]).toEqual([204, []]);
});

test("Given where the user stands, when the page puts it, then it is kept and the page gets 204", async () => {
  const response = await handler()("/api/view", { method: "PUT", body: body({ seen: ["a"] }) });
  expect([response.status, calls]).toEqual([204, [["keepView", { seen: ["a"] }]]]);
});

test("Given a change of the preferences, when the page sends it, then it gets the whole preferences as then kept", async () => {
  const response = await handler()("/api/preferences", {
    method: "PATCH",
    body: body({ model: null }),
  });
  expect([await answerOf(response), calls]).toEqual([
    { status: 200, text: '{"language":"en"}' },
    [["change", { model: null }]],
  ]);
});

test("Given the page, when it follows the events, then the stream starts with what the server holds and stays open with no time limit", async () => {
  const leave = new AbortController();
  const response = await handler()("/api/events", { signal: leave.signal });
  leave.abort();
  expect([response.headers.get("content-type"), await response.text(), timeouts]).toEqual([
    "text/event-stream",
    `event: ready\ndata: ${body({
      threads: [],
      view: { seen: [] },
      preferences: { language: "ja" },
      session: { isBusy: false, branch: "main" },
      version: "1.2.3",
    })}\n\n`,
    [0],
  ]);
});

test("Given preferences that Domain refuses to read, when the page follows the events, then it gets the refusal's status and words", async () => {
  const settings = {
    ...domainWith().settings,
    preferences: () => {
      throw new Refusal("unread", "no");
    },
  };
  expect(await answerOf(await handler(domainWith({ settings }))("/api/events"))).toEqual({
    status: 500,
    text: "spot: no",
  });
});

test("Given a request without the token, when it asks the API, then it is refused with 401 before any part of the server is asked", async () => {
  const response = await handler()("/api/tree", { headers: { "X-Spot-Token": "" } });
  expect([response.status, calls]).toEqual([401, []]);
});

test("Given the mod's probe with another Host, when it asks /spot-probe, then it gets the token's digest, as the probe comes through the sandbox's proxy and the token itself goes nowhere", async () => {
  const response = await handler()("/spot-probe", { headers: { Host: "host.docker.internal:1" } });
  expect(await answerOf(response)).toEqual({
    status: 200,
    text: new Bun.CryptoHasher("sha256").update(TOKEN).digest("hex"),
  });
});

test("Given an image, when the page asks for it, then it gets its bytes with headers that run and load nothing, as an SVG may hold script and links where a browser opens it as a document", async () => {
  const response = await handler()("/api/images/docs/a%20b.png");
  expect([Object.fromEntries(response.headers), await response.text()]).toEqual([
    {
      "cache-control": "no-store",
      "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      "content-type": "image/png",
      "x-content-type-options": "nosniff",
    },
    "docs/a b.png",
  ]);
});

test("US4. Given an image's path that isn't URL-encoded, when the page asks for it, then it is refused with 400, naming the path", async () => {
  expect(await answerOf(await handler()("/api/images/%E0%A4%A.png"))).toEqual({
    status: 400,
    text: "spot: the image's path /api/images/%E0%A4%A.png isn't URL-encoded",
  });
});

test("Given an HTML file's address, when the HTML file's sandbox asks for a file beside it with no token and Origin null, then it gets it sandboxed, an origin of no site, so that it can read neither the page's token nor spot's API, while its modules and fonts still load", async () => {
  const ask = handler();
  const { address } = htmlAddressOf(await (await ask("/api/html?path=docs%2Fdeck.html")).json());
  const response = await ask(address.replace(/deck\.html$/, "deck.css"), {
    headers: { Origin: "null", "X-Spot-Token": "" },
  });
  expect([Object.fromEntries(response.headers), await response.text()]).toEqual([
    {
      "access-control-allow-origin": "*",
      "cache-control": "no-store",
      "content-security-policy":
        "sandbox allow-scripts allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-downloads; frame-ancestors 'self'",
      "content-type": "text/css",
      "referrer-policy": "no-referrer",
      "x-content-type-options": "nosniff",
    },
    "docs|docs/deck.css",
  ]);
});

test("Given an HTML file of the repository, when the page asks for its address, then it gets an address under /html/ for that file", async () => {
  const response = await handler()("/api/html?path=docs%2Fa%20b.html");
  expect(await response.json()).toEqual({
    address: aStringMatching(/^\/html\/[A-Za-z0-9_-]{22}\/docs\/a%20b\.html$/),
  });
});

test("Given no path in the query, when the page asks for an HTML file's address, then it is refused with 400, naming path", async () => {
  expect(await answerOf(await handler()("/api/html"))).toEqual({
    status: 400,
    text: "spot: name the HTML file as path in the query",
  });
});

test.each([
  ["PUT", "/api/other"],
  ["POST", "/api/images/a.svg"],
  ["GET", "/api/threads/t"],
])(
  "Given a request that no API takes, when the page sends %s %s, then it is refused with 404",
  async (method, path) => {
    expect(await answerOf(await handler()(path, { method }))).toEqual({
      status: 404,
      text: "spot: no such API",
    });
  },
);

const PAGE_HEADERS = {
  "content-security-policy":
    "default-src 'self'; img-src 'self' data: blob: https:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'",
  "referrer-policy": "no-referrer",
  "x-content-type-options": "nosniff",
};

function built(): string {
  const dist = newFolder();
  writeFileSync(join(dist, "index.html"), "<p>index</p>");
  writeFileSync(join(dist, "LICENSES.md"), "# Licenses");
  return dist;
}

test.each(["/", "/files?path=a.md", "/%2e%2e%2fsecret"])(
  "Given the page as built, when it asks %s, then it gets index.html with the page's headers",
  async (path) => {
    const response = await handler(domainWith(), built())(path);
    expect([Object.fromEntries(response.headers), await response.text()]).toEqual([
      { ...PAGE_HEADERS, "content-type": "text/html;charset=utf-8" },
      "<p>index</p>",
    ]);
  },
);

test("Given the licenses that the build writes, when the page asks for LICENSES.md, then it gets them as plain text", async () => {
  const response = await handler(domainWith(), built())("/LICENSES.md");
  expect([response.headers.get("content-type"), await response.text()]).toEqual([
    "text/plain; charset=utf-8",
    "# Licenses",
  ]);
});

test("Given a request of another Host, when it asks for the page, then it is refused with 403", async () => {
  const response = await handler()("/", { headers: { Host: "evil:1" } });
  expect(await answerOf(response)).toEqual({
    status: 403,
    text: `spot: refused the host evil:1; open ${PAGE}/`,
  });
});
