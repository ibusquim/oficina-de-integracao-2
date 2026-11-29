import { beforeEach, describe, expect, it, vi } from "vitest";
import { pool } from "../db/pool.js";
import { createUserRepository } from "../repositories/userRepository.js";
import { createChallengeRepository } from "../repositories/challengeRepository.js";
import { resetDatabase } from "./helpers/db.js";

describe("userRepository", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it("encontra o usuário por id e devolve null quando não existe", async () => {
    const users = createUserRepository();

    const created = await users.upsertFromIdentity({
      uid: "uid-repo-1",
      email: "repo1@example.com",
      name: "Usuário Repositório"
    });

    expect(await users.findById(created.id)).toMatchObject({
      email: "repo1@example.com",
      firebaseUid: "uid-repo-1"
    });

    expect(
      await users.findById("00000000-0000-0000-0000-000000000000")
    ).toBeNull();

    expect(await users.count()).toBe(1);
  });

  it("preserva a foto anterior quando a identidade chega sem foto", async () => {
    const users = createUserRepository();

    await users.upsertFromIdentity({
      uid: "uid-repo-2",
      email: "repo2@example.com",
      name: "Com Foto",
      picture: "https://exemplo/foto.png"
    });

    const updated = await users.upsertFromIdentity({
      uid: "uid-repo-2",
      email: "repo2@example.com",
      name: "Com Foto",
      picture: null
    });

    expect(updated.photoUrl).toBe("https://exemplo/foto.png");
  });

  it("registra falhas inesperadas do pool sem derrubar o processo", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});

    pool.emit("error", new Error("falha simulada de conexão"));

    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});

describe("challengeRepository", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it("devolve null ao atualizar um desafio inexistente", async () => {
    const challenges = createChallengeRepository();

    const updated = await challenges.update("desafio-inexistente", {
      title: "Título",
      description: "Descrição válida para o teste.",
      difficulty: "facil",
      width: 4,
      height: 4,
      start: { x: 0, y: 3 },
      goal: { x: 3, y: 0 },
      obstacles: [],
      commands: [{ name: "frente()", description: "Frente" }],
      initialCode: "inicio\nfim"
    });

    expect(updated).toBeNull();
  });
});
