/**
 * Runs the scheduling engine's tests, which sit outside the root config's
 * Vitest projects while the engine lives in a lab:
 *   npx vitest run --config website/src/app/labs/scheduling/engine/vitest.config.mjs
 * Retire it when the engine moves into src/, where the `unit` project takes
 * the tests as they are.
 */
import { fileURLToPath } from "node:url";

const config = {
  test: {
    root: fileURLToPath(new URL(".", import.meta.url)),
    environment: "node",
    include: ["**/*.test.ts"],
  },
};

export default config;
