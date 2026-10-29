import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    include: ["test/postgres.integration.spec.ts", "test/migrate-ids.integration.spec.mjs"],
    fileParallelism: false,
    testTimeout: 20000,
    hookTimeout: 30000,
    env: {
      RUN_POSTGRES_TESTS: "true",
      DB_ENABLED: "true",
      DB_SYNCHRONIZE: "false",
    },
  },
});
