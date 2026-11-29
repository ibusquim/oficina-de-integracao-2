import { pool } from "../../db/pool.js";

export async function resetDatabase() {
  await pool.query(
    "TRUNCATE progresso, desafios, usuarios RESTART IDENTITY CASCADE"
  );
}

export async function insertChallenge(overrides = {}) {
  const row = {
    id: "teste-01",
    titulo: "Desafio de teste",
    descricao: "Desafio criado pelos testes automatizados.",
    dificuldade: "facil",
    largura: 5,
    altura: 5,
    inicio_x: 0,
    inicio_y: 4,
    objetivo_x: 4,
    objetivo_y: 0,
    obstaculos: [],
    ...overrides
  };

  await pool.query(
    `INSERT INTO desafios
       (id, titulo, descricao, dificuldade, largura, altura,
        inicio_x, inicio_y, objetivo_x, objetivo_y,
        obstaculos, comandos, codigo_inicial)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
    [
      row.id,
      row.titulo,
      row.descricao,
      row.dificuldade,
      row.largura,
      row.altura,
      row.inicio_x,
      row.inicio_y,
      row.objetivo_x,
      row.objetivo_y,
      JSON.stringify(row.obstaculos),
      JSON.stringify([
        { name: "frente()", description: "Uma célula para cima." }
      ]),
      "inicio\n    frente()\nfim"
    ]
  );

  return row;
}

export async function countUsers() {
  const { rows } = await pool.query(
    "SELECT COUNT(*)::int AS total FROM usuarios"
  );

  return rows[0].total;
}
