import { describe, expect, it } from "vitest";
import request from "supertest";
import { createTestApp } from "./helpers/app.js";

describe("GET /api/health", () => {
  it("informa que a API e o banco estão disponíveis", async () => {
    const { app } = createTestApp();

    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("ok");
    expect(response.body.database).toBe("up");
    expect(response.body).toHaveProperty("authMode");
    expect(response.body).toHaveProperty("version");
  });

  it("sinaliza banco indisponível sem derrubar a API", async () => {
    const { createApp } = await import("../app.js");
    const app = createApp({
      verifyToken: async () => {
        throw new Error("não usado");
      },
      checkDatabase: async () => {
        throw new Error("conexão recusada");
      }
    });

    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("degraded");
    expect(response.body.database).toBe("down");
  });

  it("responde 404 para rota inexistente", async () => {
    const { app } = createTestApp();

    const response = await request(app).get("/api/inexistente");

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });
});
