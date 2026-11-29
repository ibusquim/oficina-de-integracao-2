import { Router } from "express";

export function createAuthRoutes({ requireAuth }) {
  const router = Router();

  router.post("/session", requireAuth, (request, response) => {
    response.json({ user: request.user });
  });

  router.get("/me", requireAuth, (request, response) => {
    response.json({ user: request.user });
  });

  return router;
}
