/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 3000,
    // In development, forward API calls to the local backend.
    proxy: {
      "/api": "http://localhost:4000",
    },
  },
  preview: { port: 3000 },
  test: {
    include: ["src/**/*.test.ts"],
  },
});
