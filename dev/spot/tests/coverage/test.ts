// What bun test loads before each file of spot's unit tests, by the root's bunfig.toml: the count of
// the lines and branches that the file's tests run, written once its tests end, where SPOT_COVERAGE
// names a folder, as instrument.ts says.
import { afterAll } from "bun:test";
import { count } from "./instrument";

afterAll(count());
