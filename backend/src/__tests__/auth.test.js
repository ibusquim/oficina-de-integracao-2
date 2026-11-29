import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createTestApp } from "./helpers/app.js";
import { countUsers, resetDatabase } from "./helpers/db.js";

describe("Autenticação", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it("recusa requisição sem token", async () => {
    const { app } = createTestApp();

    const response = await request(app).get("/api/auth/me");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHENTICATED");
  });

  it("recusa token inválido", async () => {
    const { app } = createTestApp();

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer token-qualquer");

    expect(response.status).toBe(401);
  });

  it("cria o usuário no primeiro acesso e devolve o perfil", async () => {
    const { app, auth } = createTestApp();

    const response = await request(app)
      .post("/api/auth/session")
      .set("Authorization", auth("uid-1", "maria@example.com"))
      .send({});

    expect(response.status).toBe(200);
    expect(response.body.user.email).toBe("maria@example.com");
    expect(response.body.user.firebaseUid).toBe("uid-1");
    expect(response.body.user.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(await countUsers()).toBe(1);
  });

  it("é idempotente: o mesmo uid não cria usuários duplicados", async () => {
    const { app, auth } = createTestApp();
    const header = auth("uid-2", "joao@example.com");

    const first = await request(app)
      .get("/api/auth/me")
      .set("Authorization", header);
    const second = await request(app)
      .get("/api/auth/me")
      .set("Authorization", header);

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(second.body.user.id).toBe(first.body.user.id);
    expect(await countUsers()).toBe(1);
  });

  it("atualiza o nome quando o provedor devolve um novo valor", async () => {
    const { app } = createTestApp();

    await request(app)
      .get("/api/auth/me")
      .set(
        "Authorization",
        `Bearer test:uid-3:${encodeURIComponent(
          "ana@example.com"
        )}:${encodeURIComponent("Ana Antiga")}`
      );

    const response = await request(app)
      .get("/api/auth/me")
      .set(
        "Authorization",
        `Bearer test:uid-3:${encodeURIComponent(
          "ana@example.com"
        )}:${encodeURIComponent("Ana Nova")}`
      );

    expect(response.body.user.name).toBe("Ana Nova");
    expect(await countUsers()).toBe(1);
  });

  it("exige JSON válido em rotas com corpo", async () => {
    const { app, auth } = createTestApp();

    const response = await request(app)
      .post("/api/challenges")
      .set("Authorization", auth())
      .set("Content-Type", "application/json")
      .send("{invalido");

    expect(response.status).toBe(400);
  });
});
