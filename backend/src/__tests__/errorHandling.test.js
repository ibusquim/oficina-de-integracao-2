import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../app.js";

function buildAppWithFailingChallenges() {
  return createApp({
    verifyToken: async () => ({
      uid: "uid-erro",
      email: "erro@example.com",
      name: "Usuário de Erro",
      picture: null
    }),
    repositories: {
      users: {
        upsertFromIdentity: async () => ({
          id: "00000000-0000-0000-0000-000000000001",
          email: "erro@example.com"
        })
      },
      challenges: {
        listForUser: async () => {
          throw new Error("falha simulada no repositório");
        }
      },
      progress: {}
    }
  });
}

describe("Tratamento de erros", () => {
  it("converte falha inesperada em 500 sem expor detalhes internos", async () => {
    const app = buildAppWithFailingChallenges();

    const response = await request(app)
      .get("/api/challenges")
      .set("Authorization", "Bearer qualquer-token");

    expect(response.status).toBe(500);
    expect(response.body.error.code).toBe("INTERNAL_ERROR");
    expect(response.body.error.message).toBe("Erro interno do servidor.");
  });

  it("responde 404 em rota de API desconhecida", async () => {
    const app = buildAppWithFailingChallenges();

    const response = await request(app).get("/api/rota-que-nao-existe");

    expect(response.status).toBe(404);
    expect(response.body.error.message).toContain("/api/rota-que-nao-existe");
  });

  it("rejeita corpo JSON malformado com 400", async () => {
    const app = buildAppWithFailingChallenges();

    const response = await request(app)
      .post("/api/progress")
      .set("Authorization", "Bearer qualquer-token")
      .set("Content-Type", "application/json")
      .send('{"challengeId": ');

    expect(response.status).toBe(400);
  });
});
