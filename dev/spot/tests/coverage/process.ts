// What Bun loads before a script or the server that a unit test runs as a process of its own, by
// BUN_OPTIONS, which the test gives it: the count of the lines and branches that the process runs,
// written as it exits, where SPOT_COVERAGE names a folder, as instrument.ts says.
import { count } from "./instrument";

process.on("exit", count());
