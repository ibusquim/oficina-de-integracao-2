export function notFoundHandler(request, response) {
  response.status(404).json({
    error: {
      code: "NOT_FOUND",
      message: `Rota não encontrada: ${request.method} ${request.originalUrl}`
    }
  });
}

export function errorHandler(error, request, response, next) {
  const status = Number.isInteger(error?.status) ? error.status : 500;

  if (status >= 500) {
    console.error("[erro interno]", error);
  }

  response.status(status).json({
    error: {
      code:
        error?.code ?? (status === 400 ? "VALIDATION_ERROR" : "INTERNAL_ERROR"),
      message:
        status >= 500
          ? "Erro interno do servidor."
          : (error?.message ?? "Requisição inválida.")
    }
  });
}
