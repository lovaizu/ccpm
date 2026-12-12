import { count } from "./instrument";

process.on("exit", count());
