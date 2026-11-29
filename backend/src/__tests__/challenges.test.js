import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createTestApp } from "./helpers/app.js";
import { insertChallenge, resetDatabase } from "./helpers/db.js";

const novoDesafio = {
  id: "novo-desafio-01",
  title: "Novo desafio",
  description: "Desafio criado durante o teste de integração.",
  difficulty: "medio",
  width: 6,
  height: 4,
  start: { x: 0, y: 3 },
  goal: { x: 5, y: 0 },
  obstacles: [{ x: 2, y: 2 }]
};

describe("Endpoints de desafios", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it("lista desafios com a flag completed do usuário", async () => {
    const { app, auth } = createTestApp();
    await insertChallenge({ id: "teste-01" });

    const response = await request(app)
      .get("/api/challenges")
      .set("Authorization", auth());

    expect(response.status).toBe(200);
    expect(response.body.challenges).toHaveLength(1);
    expect(response.body.challenges[0]).toMatchObject({
      id: "teste-01",
      title: "Desafio de teste",
      width: 5,
      height: 5,
      start: { x: 0, y: 4 },
      goal: { x: 4, y: 0 },
      completed: false
    });
  });

  it("devolve o detalhe do desafio", async () => {
    const { app, auth } = createTestApp();
    await insertChallenge();

    const response = await request(app)
      .get("/api/challenges/teste-01")
      .set("Authorization", auth());

    expect(response.status).toBe(200);
    expect(response.body.challenge.obstacles).toEqual([]);
    expect(response.body.challenge.commands[0].name).toBe("frente()");
    expect(response.body.challenge.initialCode).toContain("inicio");
  });

  it("responde 404 para desafio inexistente", async () => {
    const { app, auth } = createTestApp();

    const response = await request(app)
      .get("/api/challenges/nao-existe")
      .set("Authorization", auth());

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe("NOT_FOUND");
  });

  it("cadastra um desafio válido", async () => {
    const { app, auth } = createTestApp();

    const response = await request(app)
      .post("/api/challenges")
      .set("Authorization", auth())
      .send(novoDesafio);

    expect(response.status).toBe(201);
    expect(response.body.challenge.id).toBe("novo-desafio-01");
    expect(response.body.challenge.completed).toBe(false);

    const listagem = await request(app)
      .get("/api/challenges")
      .set("Authorization", auth());

    expect(listagem.body.challenges).toHaveLength(1);
  });

  it("recusa desafio inválido com detalhes por campo", async () => {
    const { app, auth } = createTestApp();

    const response = await request(app)
      .post("/api/challenges")
      .set("Authorization", auth())
      .send({ ...novoDesafio, obstacles: [{ x: 99, y: 99 }] });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(response.body.error.details[0].field).toBe("obstacles[0]");
  });

  it("recusa id duplicado com 409", async () => {
    const { app, auth } = createTestApp();

    await request(app)
      .post("/api/challenges")
      .set("Authorization", auth())
      .send(novoDesafio);

    const repetido = await request(app)
      .post("/api/challenges")
      .set("Authorization", auth())
      .send(novoDesafio);

    expect(repetido.status).toBe(409);
    expect(repetido.body.error.code).toBe("CONFLICT");
  });

  it("atualiza um desafio existente", async () => {
    const { app, auth } = createTestApp();
    await insertChallenge();

    const response = await request(app)
      .put("/api/challenges/teste-01")
      .set("Authorization", auth())
      .send({ ...novoDesafio, id: "teste-01", title: "Título atualizado" });

    expect(response.status).toBe(200);
    expect(response.body.challenge.title).toBe("Título atualizado");
  });

  it("responde 404 ao atualizar desafio inexistente", async () => {
    const { app, auth } = createTestApp();

    const response = await request(app)
      .put("/api/challenges/nao-existe")
      .set("Authorization", auth())
      .send(novoDesafio);

    expect(response.status).toBe(404);
  });

  it("remove um desafio existente", async () => {
    const { app, auth } = createTestApp();
    await insertChallenge();

    const remocao = await request(app)
      .delete("/api/challenges/teste-01")
      .set("Authorization", auth());

    expect(remocao.status).toBe(204);

    const aposRemocao = await request(app)
      .get("/api/challenges/teste-01")
      .set("Authorization", auth());

    expect(aposRemocao.status).toBe(404);
  });

  it("responde 404 ao remover desafio inexistente", async () => {
    const { app, auth } = createTestApp();

    const response = await request(app)
      .delete("/api/challenges/nao-existe")
      .set("Authorization", auth());

    expect(response.status).toBe(404);
  });
});
