import { defineConfig } from "vitest/config";

export default defineConfig({
  // Prevent Vitest/Vite from loading live API keys from .env.local during unit tests.
  envDir: "./tests",
  resolve: { alias: { "@": new URL(".", import.meta.url).pathname } },
  test: { include: ["tests/**/*.test.ts"] },
});
