import { Router } from "express";

export function createProgressRoutes({ requireAuth, progress, challenges }) {
  const router = Router();

  router.use(requireAuth);

  router.get("/", async (request, response, next) => {
    try {
      const [items, summary] = await Promise.all([
        progress.listForUser(request.user.id),
        progress.summaryForUser(request.user.id)
      ]);

      response.json({ progress: items, summary });
    } catch (error) {
      next(error);
    }
  });

  router.post("/", async (request, response, next) => {
    try {
      const challengeId =
        typeof request.body?.challengeId === "string"
          ? request.body.challengeId.trim()
          : "";
      const completed = request.body?.completed ?? true;

      if (!challengeId) {
        response.status(400).json({
          error: {
            code: "VALIDATION_ERROR",
            message: "Informe o challengeId.",
            details: [{ field: "challengeId", message: "Campo obrigatório." }]
          }
        });
        return;
      }

      if (typeof completed !== "boolean") {
        response.status(400).json({
          error: {
            code: "VALIDATION_ERROR",
            message: "completed deve ser booleano.",
            details: [{ field: "completed", message: "Use true ou false." }]
          }
        });
        return;
      }

      if (!(await challenges.exists(challengeId))) {
        response.status(404).json({
          error: {
            code: "NOT_FOUND",
            message: `Desafio não encontrado: ${challengeId}`
          }
        });
        return;
      }

      const entry = await progress.upsert({
        userId: request.user.id,
        challengeId,
        completed
      });

      response.json({ progress: entry });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
