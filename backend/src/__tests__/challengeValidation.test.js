import { describe, expect, it } from "vitest";
import { validateChallengePayload } from "../validation/challengeValidation.js";
import { createTokenVerifier } from "../auth/createTokenVerifier.js";

const validPayload = {
  id: "teste-validacao",
  title: "Desafio válido",
  description: "Descrição com tamanho suficiente.",
  difficulty: "facil",
  width: 5,
  height: 4,
  start: { x: 0, y: 3 },
  goal: { x: 4, y: 0 },
  obstacles: [{ x: 1, y: 1 }],
  initialCode: "inicio\n    frente()\nfim"
};

function fields(result) {
  return result.errors.map((error) => error.field);
}

describe("validateChallengePayload", () => {
  it("aceita um desafio válido e aplica padrões", () => {
    const result = validateChallengePayload({
      id: "teste-padroes",
      title: "Desafio padrão",
      description: "Descrição com tamanho suficiente.",
      width: 5,
      height: 4,
      start: { x: 0, y: 3 },
      goal: { x: 4, y: 0 }
    });

    expect(result.ok).toBe(true);
    expect(result.value.difficulty).toBe("facil");
    expect(result.value.obstacles).toEqual([]);
    expect(result.value.commands).toHaveLength(4);
    expect(result.value.initialCode).toContain("inicio");
  });

  it("rejeita corpo que não seja objeto", () => {
    const result = validateChallengePayload(null);

    expect(result.ok).toBe(false);
    expect(fields(result)).toContain("body");
  });

  it("rejeita id fora do padrão", () => {
    const result = validateChallengePayload({
      ...validPayload,
      id: "ID Com Espaço"
    });

    expect(result.ok).toBe(false);
    expect(fields(result)).toContain("id");
  });

  it("rejeita título e descrição curtos", () => {
    const result = validateChallengePayload({
      ...validPayload,
      title: "ab",
      description: "xy"
    });

    expect(result.ok).toBe(false);
    expect(fields(result)).toContain("title");
    expect(fields(result)).toContain("description");
  });

  it("rejeita dificuldade desconhecida", () => {
    const result = validateChallengePayload({
      ...validPayload,
      difficulty: "impossivel"
    });

    expect(result.ok).toBe(false);
    expect(fields(result)).toContain("difficulty");
  });

  it("rejeita dimensões inválidas", () => {
    const result = validateChallengePayload({
      ...validPayload,
      width: 0,
      height: 99
    });

    expect(result.ok).toBe(false);
    expect(fields(result)).toContain("width");
  });

  it("rejeita posições não inteiras e fora da grade", () => {
    const naoInteira = validateChallengePayload({
      ...validPayload,
      start: { x: 1.5, y: 0 }
    });

    const foraDaGrade = validateChallengePayload({
      ...validPayload,
      goal: { x: 10, y: 0 }
    });

    expect(naoInteira.ok).toBe(false);
    expect(fields(naoInteira)).toContain("start");
    expect(foraDaGrade.ok).toBe(false);
    expect(fields(foraDaGrade)).toContain("goal");
  });

  it("rejeita objetivo igual ao início", () => {
    const result = validateChallengePayload({
      ...validPayload,
      goal: { x: 0, y: 3 }
    });

    expect(result.ok).toBe(false);
    expect(fields(result)).toContain("goal");
  });

  it("rejeita obstáculos repetidos, sobre o início e sobre o objetivo", () => {
    const result = validateChallengePayload({
      ...validPayload,
      obstacles: [
        { x: 1, y: 1 },
        { x: 1, y: 1 },
        { x: 0, y: 3 },
        { x: 4, y: 0 }
      ]
    });

    expect(result.ok).toBe(false);
    expect(fields(result)).toContain("obstacles[1]");
    expect(fields(result)).toContain("obstacles[2]");
    expect(fields(result)).toContain("obstacles[3]");
  });

  it("rejeita obstacles que não seja array", () => {
    const result = validateChallengePayload({
      ...validPayload,
      obstacles: "nada"
    });

    expect(result.ok).toBe(false);
    expect(fields(result)).toContain("obstacles");
  });

  it("rejeita comandos inválidos", () => {
    const result = validateChallengePayload({
      ...validPayload,
      commands: []
    });

    const semNome = validateChallengePayload({
      ...validPayload,
      commands: [{ description: "sem nome" }]
    });

    expect(result.ok).toBe(false);
    expect(fields(result)).toContain("commands");
    expect(semNome.ok).toBe(false);
    expect(fields(semNome)).toContain("commands[0]");
  });
});

describe("createTokenVerifier", () => {
  it("rejeita token vazio", async () => {
    const verifyToken = createTokenVerifier({ allowDevAuth: true });

    await expect(verifyToken("")).rejects.toThrow("ausente");
  });

  it("aceita token dev quando permitido", async () => {
    const verifyToken = createTokenVerifier({ allowDevAuth: true });

    const identity = await verifyToken(
      `dev:uid-dev:${encodeURIComponent("dev@example.com")}:${encodeURIComponent(
        "Dev"
      )}`
    );

    expect(identity.uid).toBe("uid-dev");
    expect(identity.email).toBe("dev@example.com");
    expect(identity.name).toBe("Dev");
  });

  it("recusa token dev quando desabilitado", async () => {
    const verifyToken = createTokenVerifier({ allowDevAuth: false });

    await expect(verifyToken("dev:uid-dev:dev@example.com:Dev")).rejects.toThrow(
      "desabilitada"
    );
  });
});
