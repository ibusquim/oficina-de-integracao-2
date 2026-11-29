export default async function globalSetup() {
  process.env.NODE_ENV = "test";

  const { runMigrations } = await import("../../db/migrate.js");
  const { pool } = await import("../../db/pool.js");

  await runMigrations();
  await pool.query(
    "TRUNCATE progresso, desafios, usuarios RESTART IDENTITY CASCADE"
  );
  await pool.end();
}
