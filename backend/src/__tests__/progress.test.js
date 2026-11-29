import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createTestApp } from "./helpers/app.js";
import { insertChallenge, resetDatabase } from "./helpers/db.js";

describe("Endpoints de progresso", () => {
  beforeEach(async () => {
    await resetDatabase();
    await insertChallenge({ id: "teste-01" });
    await insertChallenge({ id: "teste-02" });
  });

  it("inicia sem progresso registrado", async () => {
    const { app, auth } = createTestApp();

    const response = await request(app)
      .get("/api/progress")
      .set("Authorization", auth());

    expect(response.status).toBe(200);
    expect(response.body.progress).toEqual([]);
    expect(response.body.summary).toEqual({ total: 2, completed: 0 });
  });

  it("registra a conclusão de um desafio", async () => {
    const { app, auth } = createTestApp();

    const response = await request(app)
      .post("/api/progress")
      .set("Authorization", auth())
      .send({ challengeId: "teste-01", completed: true });

    expect(response.status).toBe(200);
    expect(response.body.progress.challengeId).toBe("teste-01");
    expect(response.body.progress.completed).toBe(true);
    expect(response.body.progress.completedAt).toBeTruthy();
    expect(response.body.progress.attempts).toBe(1);
  });

  it("é idempotente e incrementa tentativas", async () => {
    const { app, auth } = createTestApp();
    const header = auth();

    await request(app)
      .post("/api/progress")
      .set("Authorization", header)
      .send({ challengeId: "teste-01" });
    const segunda = await request(app)
      .post("/api/progress")
      .set("Authorization", header)
      .send({ challengeId: "teste-01" });

    expect(segunda.body.progress.attempts).toBe(2);
    expect(segunda.body.progress.completed).toBe(true);
  });

  it("não apaga a conclusão ao registrar tentativa sem sucesso", async () => {
    const { app, auth } = createTestApp();
    const header = auth();

    await request(app)
      .post("/api/progress")
      .set("Authorization", header)
      .send({ challengeId: "teste-01", completed: true });

    const tentativa = await request(app)
      .post("/api/progress")
      .set("Authorization", header)
      .send({ challengeId: "teste-01", completed: false });

    expect(tentativa.body.progress.completed).toBe(true);
    expect(tentativa.body.progress.completedAt).toBeTruthy();
    expect(tentativa.body.progress.attempts).toBe(2);
  });

  it("reflete a conclusão na listagem de desafios", async () => {
    const { app, auth } = createTestApp();
    const header = auth();

    await request(app)
      .post("/api/progress")
      .set("Authorization", header)
      .send({ challengeId: "teste-01" });

    const desafios = await request(app)
      .get("/api/challenges")
      .set("Authorization", header);

    const alvo = desafios.body.challenges.find((item) => item.id === "teste-01");
    const outro = desafios.body.challenges.find((item) => item.id === "teste-02");

    expect(alvo.completed).toBe(true);
    expect(outro.completed).toBe(false);
  });

  it("devolve resumo com total e concluídos", async () => {
    const { app, auth } = createTestApp();
    const header = auth();

    await request(app)
      .post("/api/progress")
      .set("Authorization", header)
      .send({ challengeId: "teste-01" });
    await request(app)
      .post("/api/progress")
      .set("Authorization", header)
      .send({ challengeId: "teste-02" });

    const response = await request(app)
      .get("/api/progress")
      .set("Authorization", header);

    expect(response.body.summary).toEqual({ total: 2, completed: 2 });
    expect(response.body.progress).toHaveLength(2);
    expect(response.body.progress[0].challengeTitle).toBe("Desafio de teste");
  });

  it("isola o progresso por usuário", async () => {
    const { app, auth } = createTestApp();

    await request(app)
      .post("/api/progress")
      .set("Authorization", auth("uid-a", "a@example.com"))
      .send({ challengeId: "teste-01" });

    const outroUsuario = await request(app)
      .get("/api/progress")
      .set("Authorization", auth("uid-b", "b@example.com"));

    expect(outroUsuario.body.progress).toEqual([]);
    expect(outroUsuario.body.summary).toEqual({ total: 2, completed: 0 });
  });

  it("exige challengeId", async () => {
    const { app, auth } = createTestApp();

    const response = await request(app)
      .post("/api/progress")
      .set("Authorization", auth())
      .send({ completed: true });

    expect(response.status).toBe(400);
    expect(response.body.error.details[0].field).toBe("challengeId");
  });

  it("exige completed booleano quando informado", async () => {
    const { app, auth } = createTestApp();

    const response = await request(app)
      .post("/api/progress")
      .set("Authorization", auth())
      .send({ challengeId: "teste-01", completed: "sim" });

    expect(response.status).toBe(400);
    expect(response.body.error.details[0].field).toBe("completed");
  });

  it("responde 404 para desafio inexistente", async () => {
    const { app, auth } = createTestApp();

    const response = await request(app)
      .post("/api/progress")
      .set("Authorization", auth())
      .send({ challengeId: "nao-existe" });

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });
});
