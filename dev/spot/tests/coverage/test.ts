import { afterAll } from "bun:test";
import { count } from "./instrument";

afterAll(count());
