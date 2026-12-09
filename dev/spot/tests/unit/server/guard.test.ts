import { expect, test } from "bun:test";
import { refusalOf } from "../../../../../plugins/spot/server/guard";

const EXPECTED = { host: "127.0.0.1:4100", token: "AAAAAAAAAAAAAAAAAAAAAA" };
const PAGE = "http://127.0.0.1:4100";

function request(path: string, method: string, headers: Record<string, string>): Request {
  return new Request(`${PAGE}${path}`, { method, headers: { Host: EXPECTED.host, ...headers } });
}

// The status and text of a refusal, or undefined where the guard lets the request in.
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
