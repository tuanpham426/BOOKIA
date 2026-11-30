import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  build: {
    rollupOptions: {
      output: { manualChunks: { react: ["react", "react-dom", "react-router-dom"], motion: ["motion/react"], query: ["@tanstack/react-query"] } },
      onwarn(warning, warn) {
        if (warning.code === "MODULE_LEVEL_DIRECTIVE" && warning.message.includes('"use client"')) return;
        warn(warning);
      },
    },
  },
  server: {
    // Explicitly permit the preview supervisor's hostname.
    allowedHosts: ["terminal.local"],
  },
});
