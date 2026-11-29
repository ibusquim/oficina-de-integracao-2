import { Router } from "express";
import { validateChallengePayload } from "../validation/challengeValidation.js";

export function createChallengeRoutes({ requireAuth, challenges }) {
  const router = Router();

  router.use(requireAuth);

  router.get("/", async (request, response, next) => {
    try {
      const items = await challenges.listForUser(request.user.id);
      response.json({ challenges: items });
    } catch (error) {
      next(error);
    }
  });

  router.get("/:id", async (request, response, next) => {
    try {
      const challenge = await challenges.findById(
        request.params.id,
        request.user.id
      );

      if (!challenge) {
        response.status(404).json({
          error: {
            code: "NOT_FOUND",
            message: `Desafio não encontrado: ${request.params.id}`
          }
        });
        return;
      }

      response.json({ challenge });
    } catch (error) {
      next(error);
    }
  });

  router.post("/", async (request, response, next) => {
    try {
      const result = validateChallengePayload(request.body);

      if (!result.ok) {
        response.status(400).json({
          error: {
            code: "VALIDATION_ERROR",
            message: "Dados do desafio inválidos.",
            details: result.errors
          }
        });
        return;
      }

      if (await challenges.exists(result.value.id)) {
        response.status(409).json({
          error: {
            code: "CONFLICT",
            message: `Já existe um desafio com o id "${result.value.id}".`
          }
        });
        return;
      }

      const challenge = await challenges.create(result.value);
      response.status(201).json({ challenge });
    } catch (error) {
      next(error);
    }
  });

  router.put("/:id", async (request, response, next) => {
    try {
      const result = validateChallengePayload({
        ...request.body,
        id: request.params.id
      });

      if (!result.ok) {
        response.status(400).json({
          error: {
            code: "VALIDATION_ERROR",
            message: "Dados do desafio inválidos.",
            details: result.errors
          }
        });
        return;
      }

      if (!(await challenges.exists(request.params.id))) {
        response.status(404).json({
          error: {
            code: "NOT_FOUND",
            message: `Desafio não encontrado: ${request.params.id}`
          }
        });
        return;
      }

      const challenge = await challenges.update(
        request.params.id,
        result.value
      );

      response.json({ challenge });
    } catch (error) {
      next(error);
    }
  });

  router.delete("/:id", async (request, response, next) => {
    try {
      const removed = await challenges.remove(request.params.id);

      if (!removed) {
        response.status(404).json({
          error: {
            code: "NOT_FOUND",
            message: `Desafio não encontrado: ${request.params.id}`
          }
        });
        return;
      }

      response.status(204).end();
    } catch (error) {
      next(error);
    }
  });

  return router;
}
