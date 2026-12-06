import path from "node:path";
import { defineConfig } from "vitest/config";

// Runs against `.next/standalone`, so only after `bun run build`.
export default defineConfig({
  test: {
    environment: "node",
    alias: { "@": path.resolve(__dirname, ".") },
    include: ["tests/standalone/**/*.test.ts"],
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 90_000,
  },
});
