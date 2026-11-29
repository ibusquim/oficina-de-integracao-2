export const DIFFICULTIES = ["facil", "medio", "dificil"];

export const DEFAULT_COMMANDS = [
  { name: "frente()", description: "Uma célula para cima." },
  { name: "tras()", description: "Uma célula para baixo." },
  { name: "direita()", description: "Uma célula para a direita." },
  { name: "esquerda()", description: "Uma célula para a esquerda." }
];

const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_OBSTACLES = 200;
const MAX_DIMENSION = 30;

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isInteger(value) {
  return Number.isInteger(value);
}

function validatePosition(value, field, width, height, errors) {
  if (!isPlainObject(value)) {
    errors.push({ field, message: "Informe um objeto com x e y inteiros." });
    return null;
  }

  if (!isInteger(value.x) || !isInteger(value.y)) {
    errors.push({ field, message: "x e y devem ser números inteiros." });
    return null;
  }

  if (value.x < 0 || value.x >= width || value.y < 0 || value.y >= height) {
    errors.push({ field, message: "A posição deve estar dentro da grade." });
    return null;
  }

  return { x: value.x, y: value.y };
}

export function validateChallengePayload(payload) {
  const errors = [];

  if (!isPlainObject(payload)) {
    return {
      ok: false,
      errors: [
        {
          field: "body",
          message: "Envie um objeto JSON com os dados do desafio."
        }
      ]
    };
  }

  const rawId = typeof payload.id === "string" ? payload.id.trim() : "";

  if (rawId.length < 3 || rawId.length > 60 || !ID_PATTERN.test(rawId)) {
    errors.push({
      field: "id",
      message:
        "O id deve ter de 3 a 60 caracteres, usando apenas letras minúsculas, números e hífen."
    });
  }

  const title = typeof payload.title === "string" ? payload.title.trim() : "";

  if (title.length < 3 || title.length > 120) {
    errors.push({
      field: "title",
      message: "O título deve ter entre 3 e 120 caracteres."
    });
  }

  const description =
    typeof payload.description === "string" ? payload.description.trim() : "";

  if (description.length < 3 || description.length > 500) {
    errors.push({
      field: "description",
      message: "A descrição deve ter entre 3 e 500 caracteres."
    });
  }

  const difficulty = payload.difficulty ?? "facil";

  if (!DIFFICULTIES.includes(difficulty)) {
    errors.push({
      field: "difficulty",
      message: `Dificuldade inválida. Use: ${DIFFICULTIES.join(", ")}.`
    });
  }

  const width = payload.width;
  const height = payload.height;
  const dimensionsOk =
    isInteger(width) &&
    isInteger(height) &&
    width > 0 &&
    height > 0 &&
    width <= MAX_DIMENSION &&
    height <= MAX_DIMENSION;

  if (!dimensionsOk) {
    errors.push({
      field: "width",
      message: `width e height devem ser inteiros entre 1 e ${MAX_DIMENSION}.`
    });
  }

  const start = dimensionsOk
    ? validatePosition(payload.start, "start", width, height, errors)
    : null;

  const goal = dimensionsOk
    ? validatePosition(payload.goal, "goal", width, height, errors)
    : null;

  if (start && goal && start.x === goal.x && start.y === goal.y) {
    errors.push({
      field: "goal",
      message: "O objetivo deve ser diferente da posição inicial."
    });
  }

  const rawObstacles = payload.obstacles ?? [];
  const obstacles = [];

  if (!Array.isArray(rawObstacles)) {
    errors.push({
      field: "obstacles",
      message: "obstacles deve ser um array de posições."
    });
  } else {
    if (rawObstacles.length > MAX_OBSTACLES) {
      errors.push({
        field: "obstacles",
        message: `Máximo de ${MAX_OBSTACLES} obstáculos por desafio.`
      });
    }

    const seen = new Set();

    rawObstacles.forEach((candidate, index) => {
      const field = `obstacles[${index}]`;
      const position = dimensionsOk
        ? validatePosition(candidate, field, width, height, errors)
        : null;

      if (!position) {
        return;
      }

      const key = `${position.x},${position.y}`;

      if (seen.has(key)) {
        errors.push({ field, message: "Obstáculo repetido." });
        return;
      }

      seen.add(key);

      if (start && position.x === start.x && position.y === start.y) {
        errors.push({
          field,
          message: "Um obstáculo não pode ocupar a posição inicial."
        });
        return;
      }

      if (goal && position.x === goal.x && position.y === goal.y) {
        errors.push({
          field,
          message: "Um obstáculo não pode ocupar o objetivo."
        });
        return;
      }

      obstacles.push(position);
    });
  }

  const rawCommands = payload.commands ?? DEFAULT_COMMANDS;
  let commands = DEFAULT_COMMANDS;

  if (!Array.isArray(rawCommands) || rawCommands.length === 0) {
    errors.push({
      field: "commands",
      message: "commands deve ser um array com ao menos um comando."
    });
  } else {
    commands = [];

    rawCommands.forEach((candidate, index) => {
      const field = `commands[${index}]`;

      if (
        !isPlainObject(candidate) ||
        typeof candidate.name !== "string" ||
        candidate.name.trim() === ""
      ) {
        errors.push({
          field,
          message: "Cada comando precisa de um name não vazio."
        });
        return;
      }

      commands.push({
        name: candidate.name.trim(),
        description:
          typeof candidate.description === "string"
            ? candidate.description.trim()
            : ""
      });
    });
  }

  const initialCode =
    typeof payload.initialCode === "string" && payload.initialCode.trim() !== ""
      ? payload.initialCode
      : "inicio\n    frente()\nfim";

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      id: rawId,
      title,
      description,
      difficulty,
      width,
      height,
      start,
      goal,
      obstacles,
      commands,
      initialCode
    }
  };
}
