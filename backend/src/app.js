import express from "express";
import cors from "cors";
import { config } from "./config.js";
import { pool } from "./db/pool.js";
import { createTokenVerifier } from "./auth/createTokenVerifier.js";
import { createRequireAuth } from "./middleware/createRequireAuth.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandlers.js";
import { userRepository } from "./repositories/userRepository.js";
import { challengeRepository } from "./repositories/challengeRepository.js";
import { progressRepository } from "./repositories/progressRepository.js";
import { createAuthRoutes } from "./routes/authRoutes.js";
import { createChallengeRoutes } from "./routes/challengeRoutes.js";
import { createProgressRoutes } from "./routes/progressRoutes.js";

export function createApp({
  verifyToken = createTokenVerifier(),
  repositories = {
    users: userRepository,
    challenges: challengeRepository,
    progress: progressRepository
  },
  checkDatabase = async () => {
    await pool.query("SELECT 1");
  }
} = {}) {
  const app = express();

  app.disable("x-powered-by");
  app.use(cors({ origin: config.corsOrigins }));
  app.use(express.json({ limit: "64kb" }));

  app.get("/api/health", async (request, response) => {
    let database = "up";

    try {
      await checkDatabase();
    } catch (error) {
      database = "down";
      console.error("Health check: banco indisponível:", error.message);
    }

    response.json({
      status: database === "up" ? "ok" : "degraded",
      database,
      authMode: config.allowDevAuth ? "dev-enabled" : config.authMode,
      version: "0.2.0"
    });
  });

  const requireAuth = createRequireAuth(verifyToken, repositories.users);

  app.use("/api/auth", createAuthRoutes({ requireAuth }));

  app.use(
    "/api/challenges",
    createChallengeRoutes({
      requireAuth,
      challenges: repositories.challenges
    })
  );

  app.use(
    "/api/progress",
    createProgressRoutes({
      requireAuth,
      progress: repositories.progress,
      challenges: repositories.challenges
    })
  );

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
