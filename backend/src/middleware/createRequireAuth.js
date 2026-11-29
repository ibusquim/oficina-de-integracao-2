export function createRequireAuth(verifyToken, users) {
  return async function requireAuth(request, response, next) {
    try {
      const header = request.headers.authorization ?? "";
      const [scheme, token] = header.split(" ");

      if (scheme !== "Bearer" || !token) {
        response.status(401).json({
          error: {
            code: "UNAUTHENTICATED",
            message: "Envie o header Authorization: Bearer <token>."
          }
        });
        return;
      }

      const identity = await verifyToken(token);
      const user = await users.upsertFromIdentity(identity);

      request.user = user;
      next();
    } catch (error) {
      const status = Number.isInteger(error?.status) ? error.status : 401;

      response.status(status).json({
        error: {
          code: error?.code ?? "UNAUTHENTICATED",
          message: error?.message ?? "Falha na autenticação."
        }
      });
    }
  };
}
