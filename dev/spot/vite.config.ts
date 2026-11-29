// How the page is built: Solid in client mode, with the routes of src/routes/ and Tailwind's
// classes, into the plugin's dist/, which spot's server hands to the browser.
import solid from "@solidjs/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { fileRoutes } from "filesystem-routing/vite";
import { defineConfig } from "vite";

// Where spot's server/index.ts reads the page from.
const DIST = "../../plugins/spot/dist";

export default defineConfig({
  plugins: [
    // `extensions` has the plugin compile the `?pick=` route modules that fileRoutes emits.
    solid({ start: true, extensions: [".jsx", ".tsx"] }),
    fileRoutes({ types: true }),
    tailwindcss(),
    {
      // Solid's plugin sets the page's folder to dist/client, so this one, after it, moves it.
      name: "spot:dist",
      enforce: "post",
      configEnvironment(name, config) {
        if (name === "client") config.build = { ...config.build, outDir: DIST, emptyOutDir: true };
      },
    },
  ],
  // UI SDK's components and the app share one copy of its core, as UI SDK's installation says.
  optimizeDeps: { exclude: ["@ui-sdk/core"] },
  build: { target: "esnext", assetsInlineLimit: 0 },
});
