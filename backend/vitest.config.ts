import { defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  // Resolves the path aliases declared in tsconfig.json, including the ones
  // added by `nest g library`.
  plugins: [tsconfigPaths()],
  test: {
    // Routine tests must not connect merely because the local API enables PostgreSQL.
    env: { DB_ENABLED: "false", RUN_POSTGRES_TESTS: "false" },
    globals: true,
    root: "./",
    include: ["**/*.spec.ts"],
  },
});
