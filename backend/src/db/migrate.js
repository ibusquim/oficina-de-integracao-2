import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { pool } from "./pool.js";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const migrationsDir = path.join(currentDir, "migrations");

export async function runMigrations(db = pool) {
  await db.query(`
    CREATE TABLE IF NOT EXISTS migracoes (
      nome TEXT PRIMARY KEY,
      aplicada_em TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);

  const files = (await readdir(migrationsDir))
    .filter((file) => file.endsWith(".sql"))
    .sort();

  for (const file of files) {
    const { rowCount } = await db.query(
      "SELECT 1 FROM migracoes WHERE nome = $1",
      [file]
    );

    if (rowCount > 0) {
      continue;
    }

    const sql = await readFile(path.join(migrationsDir, file), "utf8");
    const client = await db.connect();

    try {
      await client.query("BEGIN");
      await client.query(sql);
      await client.query("INSERT INTO migracoes (nome) VALUES ($1)", [file]);
      await client.query("COMMIT");
      console.log(`Migração aplicada: ${file}`);
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  console.log("Migrações concluídas.");
}

const isMain =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  try {
    await runMigrations();
  } catch (error) {
    console.error("Falha ao aplicar migrações:", error);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}
