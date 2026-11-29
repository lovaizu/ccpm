// Which page each address shows: the routes of src/routes/, by the file-routes convention.
import { createRouter } from "@solidjs/router";
import { fileRoutes } from "@solidjs/router/fs";
import { pageRoutes } from "virtual:file-routes";

export const Router = createRouter({ routes: fileRoutes(pageRoutes) });
