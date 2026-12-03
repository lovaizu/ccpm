import { expect, test } from "bun:test";
import { isPublished } from "../../../../../plugins/spot/hooks/published";
import { engineFor } from "./engine";

const TOKEN = "PM0mWATtMWrk8ORqrghs0A";
const URL = `http://127.0.0.1:7612/#token=${TOKEN}`;

test("Given no port published, when the mod asks the host's port, then the sandbox's proxy answers 502 and it isn't published", async () => {
  const engine = engineFor(() => {});
  engine.answer("http.fetch /spot-probe", "http.fetch, the probe of a port not published");
  expect([await isPublished(engine.$, URL), engine.calls]).toEqual([
    false,
    [{ call: "http.fetch", args: ["http://host.docker.internal:7612/spot-probe"] }],
  ]);
});

test("Given the request to the host's port fails, when the mod asks it, then it isn't published", async () => {
  const engine = engineFor(() => {});
  engine.answer("http.fetch /spot-probe", "http.fetch, a socket that isn't there");
  expect(await isPublished(engine.$, URL)).toBe(false);
});

test("Given the host's port published to this session's server, when the mod asks it, then the answer is the token's proof and it is published", async () => {
  const engine = engineFor(() => {});
  engine.answer(
    "http.fetch /spot-probe",
    "http.fetch, the probe of a port that reaches the server of the token",
  );
  expect(await isPublished(engine.$, URL)).toBe(true);
});

test("Given the host's port reaching another server, when the mod asks it, then its answer isn't the proof and it isn't published", async () => {
  const engine = engineFor(() => {});
  engine.answer(
    "http.fetch /spot-probe",
    "http.fetch, the probe of a port that reaches another server",
  );
  expect(await isPublished(engine.$, URL)).toBe(false);
});

test("Given a URL with no token, when the mod asks the host's port that reaches the server, then the proof isn't that of no token and it isn't published", async () => {
  const engine = engineFor(() => {});
  engine.answer(
    "http.fetch /spot-probe",
    "http.fetch, the probe of a port that reaches the server of the token",
  );
  expect(await isPublished(engine.$, "http://127.0.0.1:7612/")).toBe(false);
});
