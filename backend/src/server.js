import { createApp } from "./app.js";
import { config } from "./config.js";
import { pool } from "./db/pool.js";
import { runMigrations } from "./db/migrate.js";
import { seedChallenges } from "./db/seed.js";

const app = createApp();

async function start() {
  try {
    await runMigrations();

    if (config.nodeEnv !== "production") {
      await seedChallenges();
    }

    app.listen(config.port, "127.0.0.1", () => {
      console.log(
        `MoveCode API em http://127.0.0.1:${config.port} ` +
          `(auth: ${config.allowDevAuth ? "dev habilitado" : config.authMode})`
      );
    });
  } catch (error) {
    console.error("Falha ao iniciar a API:", error);
    process.exitCode = 1;
    await pool.end();
  }
}

start();
