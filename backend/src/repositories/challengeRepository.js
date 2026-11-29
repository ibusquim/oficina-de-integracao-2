import { pool } from "../db/pool.js";

function mapChallenge(row) {
  return {
    id: row.id,
    title: row.titulo,
    description: row.descricao,
    difficulty: row.dificuldade,
    width: row.largura,
    height: row.altura,
    start: { x: row.inicio_x, y: row.inicio_y },
    goal: { x: row.objetivo_x, y: row.objetivo_y },
    obstacles: row.obstaculos ?? [],
    commands: row.comandos ?? [],
    initialCode: row.codigo_inicial,
    completed: Boolean(row.concluido ?? false)
  };
}

const SELECT_WITH_PROGRESS = `
  SELECT d.*, COALESCE(p.concluido, false) AS concluido
  FROM desafios d
  LEFT JOIN progresso p
    ON p.desafio_id = d.id AND p.usuario_id = $1
`;

export function createChallengeRepository(db = pool) {
  return {
    async listForUser(userId) {
      const { rows } = await db.query(
        `${SELECT_WITH_PROGRESS}
         ORDER BY d.criado_em ASC, d.id ASC`,
        [userId]
      );

      return rows.map(mapChallenge);
    },

    async findById(id, userId) {
      const { rows } = await db.query(
        `${SELECT_WITH_PROGRESS} WHERE d.id = $2`,
        [userId, id]
      );

      return rows[0] ? mapChallenge(rows[0]) : null;
    },

    async exists(id) {
      const { rowCount } = await db.query(
        "SELECT 1 FROM desafios WHERE id = $1",
        [id]
      );

      return rowCount > 0;
    },

    async create(challenge) {
      const { rows } = await db.query(
        `INSERT INTO desafios
           (id, titulo, descricao, dificuldade, largura, altura,
            inicio_x, inicio_y, objetivo_x, objetivo_y,
            obstaculos, comandos, codigo_inicial)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
         RETURNING *`,
        [
          challenge.id,
          challenge.title,
          challenge.description,
          challenge.difficulty,
          challenge.width,
          challenge.height,
          challenge.start.x,
          challenge.start.y,
          challenge.goal.x,
          challenge.goal.y,
          JSON.stringify(challenge.obstacles),
          JSON.stringify(challenge.commands),
          challenge.initialCode
        ]
      );

      return mapChallenge(rows[0]);
    },

    async update(id, challenge) {
      const { rows } = await db.query(
        `UPDATE desafios SET
           titulo = $2,
           descricao = $3,
           dificuldade = $4,
           largura = $5,
           altura = $6,
           inicio_x = $7,
           inicio_y = $8,
           objetivo_x = $9,
           objetivo_y = $10,
           obstaculos = $11,
           comandos = $12,
           codigo_inicial = $13,
           atualizado_em = now()
         WHERE id = $1
         RETURNING *`,
        [
          id,
          challenge.title,
          challenge.description,
          challenge.difficulty,
          challenge.width,
          challenge.height,
          challenge.start.x,
          challenge.start.y,
          challenge.goal.x,
          challenge.goal.y,
          JSON.stringify(challenge.obstacles),
          JSON.stringify(challenge.commands),
          challenge.initialCode
        ]
      );

      return rows[0] ? mapChallenge(rows[0]) : null;
    },

    async remove(id) {
      const { rowCount } = await db.query(
        "DELETE FROM desafios WHERE id = $1",
        [id]
      );

      return rowCount > 0;
    }
  };
}

export const challengeRepository = createChallengeRepository();
