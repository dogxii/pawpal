import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";

/* Builds the framework-free embed script into dist/embed.js. Runs after the site build. */
export default defineConfig({
	build: {
		outDir: "dist",
		emptyOutDir: false,
		copyPublicDir: false,
		lib: {
			entry: fileURLToPath(new URL("./src/engine/embed.ts", import.meta.url)),
			name: "PawPal",
			formats: ["iife"],
			fileName: () => "embed.js",
		},
	},
});
