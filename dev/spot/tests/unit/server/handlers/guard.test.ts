import { expect, test } from "bun:test";
import { Refusal } from "../../../../../../plugins/spot/server/domain/refusal";
import { thrown } from "../../thrown";
import {
  htmlAddressFor,
  openedBy,
  refusalOf,
} from "../../../../../../plugins/spot/server/handlers/guard";

const EXPECTED = { host: "127.0.0.1:4100", token: "AAAAAAAAAAAAAAAAAAAAAA" };
const PAGE = "http://127.0.0.1:4100";

function request(path: string, method: string, headers: Record<string, string>): Request {
  return new Request(`${PAGE}${path}`, { method, headers: { Host: EXPECTED.host, ...headers } });
}

async function answerOf(refusal: Response | undefined) {
  return refusal && { status: refusal.status, text: await refusal.text() };
}

test("Given a GET of the page with no Origin, when the guard reads it, then it lets it in", () => {
  expect(refusalOf(request("/", "GET", {}), EXPECTED)).toBeUndefined();
});

test("Given a HEAD of the page with no Origin, when the guard reads it, then it lets it in", () => {
  expect(refusalOf(request("/", "HEAD", {}), EXPECTED)).toBeUndefined();
});

test("Given a POST to the API from the page with the token, when the guard reads it, then it lets it in", () => {
  const sent = request("/api/commands", "POST", { Origin: PAGE, "X-Spot-Token": EXPECTED.token });
  expect(refusalOf(sent, EXPECTED)).toBeUndefined();
});

test("Given another Host, when the guard reads the request, then it refuses with 403, naming the host and the page's address", async () => {
  const sent = new Request(`${PAGE}/`, { headers: { Host: "evil.example:4100" } });
  expect(await answerOf(refusalOf(sent, EXPECTED))).toEqual({
    status: 403,
    text: "spot: refused the host evil.example:4100; open http://127.0.0.1:4100/",
  });
});

test("Given another Origin on a GET, when the guard reads it, then it refuses with 403, naming the origin", async () => {
  const sent = request("/", "GET", { Origin: "http://evil.example" });
  expect(await answerOf(refusalOf(sent, EXPECTED))).toEqual({
    status: 403,
    text: "spot: refused a request from http://evil.example",
  });
});

test("Given a POST with no Origin, when the guard reads it, then it refuses with 403, naming no page", async () => {
  const sent = request("/api/commands", "POST", { "X-Spot-Token": EXPECTED.token });
  expect(await answerOf(refusalOf(sent, EXPECTED))).toEqual({
    status: 403,
    text: "spot: refused a request from no page",
  });
});

test("Given a GET of the API with no token, when the guard reads it, then it refuses with 401", async () => {
  expect(await answerOf(refusalOf(request("/api/events", "GET", {}), EXPECTED))).toEqual({
    status: 401,
    text: "spot: refused a request without this session's token",
  });
});

test("Given a GET of the API with a token of the same length but another, when the guard reads it, then it refuses with 401", async () => {
  const sent = request("/api/events", "GET", { "X-Spot-Token": "BAAAAAAAAAAAAAAAAAAAAA" });
  expect(await answerOf(refusalOf(sent, EXPECTED))).toEqual({
    status: 401,
    text: "spot: refused a request without this session's token",
  });
});

test("Given a GET of the API with a shorter token, when the guard reads it, then it refuses with 401", async () => {
  const sent = request("/api/events", "GET", { "X-Spot-Token": "A" });
  expect(await answerOf(refusalOf(sent, EXPECTED))).toEqual({
    status: 401,
    text: "spot: refused a request without this session's token",
  });
});

test("Given a GET under /html/ from an HTML file's sandbox, whose Origin is null, when the guard reads it, then it lets it in", () => {
  expect(
    refusalOf(request("/html/key/deck.css", "GET", { Origin: "null" }), EXPECTED),
  ).toBeUndefined();
});

test("Given a GET of the API from an HTML file's sandbox, whose Origin is null, when the guard reads it, then it refuses with 403", async () => {
  const sent = request("/api/events", "GET", { Origin: "null", "X-Spot-Token": EXPECTED.token });
  expect(await answerOf(refusalOf(sent, EXPECTED))).toEqual({
    status: 403,
    text: "spot: refused a request from null",
  });
});

test("Given a POST under /html/ whose Origin is null, when the guard reads it, then it refuses with 403", async () => {
  const sent = request("/html/key/deck.html", "POST", { Origin: "null" });
  expect(await answerOf(refusalOf(sent, EXPECTED))).toEqual({
    status: 403,
    text: "spot: refused a request from null",
  });
});

const TOKEN = EXPECTED.token;
const keyIn = (address: string) => address.split("/")[2];

test("Given an HTML file whose name has a space, when its address is made, then it gets the HTML path, a key of 22 URL-safe characters, and the file's path with each part encoded", () => {
  expect(htmlAddressFor("docs/slides/a b.html", TOKEN)).toMatch(
    /^\/html\/[A-Za-z0-9_-]{22}\/docs\/slides\/a%20b\.html$/,
  );
});

test("Given two HTML files of one folder, when their addresses are made, then both carry the same key", () => {
  expect(keyIn(htmlAddressFor("docs/slides/a.html", TOKEN))).toBe(
    keyIn(htmlAddressFor("docs/slides/b.html", TOKEN)),
  );
});

test("Given HTML files of two folders, when their addresses are made, then each carries a key of its own", () => {
  expect(keyIn(htmlAddressFor("docs/slides/a.html", TOKEN))).not.toBe(
    keyIn(htmlAddressFor("docs/a.html", TOKEN)),
  );
});

test("Given one HTML file, when servers of two tokens give its address, then each carries a key of its own", () => {
  expect(htmlAddressFor("docs/a.html", TOKEN)).not.toBe(
    htmlAddressFor("docs/a.html", "BAAAAAAAAAAAAAAAAAAAAA"),
  );
});

test("Given an HTML file's address, when a file beside or under it is asked by a relative address, then it gives that path and the HTML file's folder", () => {
  const address = new URL(
    "assets/a%20b.css",
    `http://spot${htmlAddressFor("docs/deck.html", TOKEN)}`,
  );
  expect(openedBy(address.pathname, TOKEN)).toEqual({
    path: "docs/assets/a b.css",
    folder: "docs",
  });
});

const OUTSIDE = (path: string) => ({
  type: Refusal,
  message: `${path} lies outside the folder of the HTML file that asks for it`,
});

test("Given a file in a folder beside the HTML file's, when the HTML file asks for it through .., then it is refused, naming the path", () => {
  const address = new URL(
    "../images/a.png",
    `http://spot${htmlAddressFor("docs/s/deck.html", TOKEN)}`,
  );
  expect(thrown(() => openedBy(address.pathname, TOKEN))).toEqual(OUTSIDE("docs/images/a.png"));
});

test("Given an address that another token made, when it's opened, then it is refused", () => {
  const address = htmlAddressFor("docs/a.html", "BAAAAAAAAAAAAAAAAAAAAA");
  expect(thrown(() => openedBy(address, TOKEN))).toEqual(OUTSIDE("docs/a.html"));
});

test("Given an address that isn't URL-encoded, when it's opened, then it is refused, naming the address", () => {
  expect(thrown(() => openedBy("/html/key/%E0%A4%A.css", TOKEN))).toEqual({
    type: Refusal,
    message: "the address /html/key/%E0%A4%A.css isn't URL-encoded",
  });
});
