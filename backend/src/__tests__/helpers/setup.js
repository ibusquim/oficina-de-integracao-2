import { afterAll } from "vitest";
import { closePool } from "../../db/pool.js";

afterAll(async () => {
  await closePool();
});
