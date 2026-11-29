import { pool } from "../db/pool.js";

function mapProgress(row) {
  return {
    challengeId: row.desafio_id,
    challengeTitle: row.titulo,
    completed: Boolean(row.concluido),
    completedAt: row.concluido_em,
    attempts: row.tentativas
  };
}

export function createProgressRepository(db = pool) {
  return {
    async listForUser(userId) {
      const { rows } = await db.query(
        `SELECT p.desafio_id, p.concluido, p.concluido_em, p.tentativas, d.titulo
         FROM progresso p
         JOIN desafios d ON d.id = p.desafio_id
         WHERE p.usuario_id = $1
         ORDER BY d.criado_em ASC, d.id ASC`,
        [userId]
      );

      return rows.map(mapProgress);
    },

    async summaryForUser(userId) {
      const { rows } = await db.query(
        `SELECT
           COUNT(d.id)::int AS total,
           COUNT(d.id) FILTER (WHERE COALESCE(p.concluido, false))::int AS completed
         FROM desafios d
         LEFT JOIN progresso p
           ON p.desafio_id = d.id AND p.usuario_id = $1`,
        [userId]
      );

      return { total: rows[0].total, completed: rows[0].completed };
    },

    async upsert({ userId, challengeId, completed }) {
      const { rows } = await db.query(
        `INSERT INTO progresso
           (usuario_id, desafio_id, concluido, concluido_em, tentativas)
         VALUES ($1, $2, $3, CASE WHEN $3 THEN now() ELSE NULL END, 1)
         ON CONFLICT (usuario_id, desafio_id) DO UPDATE SET
           concluido = progresso.concluido OR EXCLUDED.concluido,
           concluido_em = COALESCE(progresso.concluido_em, EXCLUDED.concluido_em),
           tentativas = progresso.tentativas + 1,
           atualizado_em = now()
         RETURNING *`,
        [userId, challengeId, completed]
      );

      const row = rows[0];

      return {
        challengeId: row.desafio_id,
        completed: Boolean(row.concluido),
        completedAt: row.concluido_em,
        attempts: row.tentativas
      };
    }
  };
}

export const progressRepository = createProgressRepository();
