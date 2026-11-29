import pg from "pg";
import { config } from "../config.js";

const { Pool } = pg;

if (!config.databaseUrl) {
  throw new Error(
    "DATABASE_URL não configurada. Copie backend/.env.example para backend/.env " +
      "e suba o PostgreSQL com `docker compose up -d postgres`."
  );
}

export const pool = new Pool({
  connectionString: config.databaseUrl,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000
});

pool.on("error", (error) => {
  console.error("Erro inesperado no pool do PostgreSQL:", error.message);
});

export async function closePool() {
  await pool.end();
}
