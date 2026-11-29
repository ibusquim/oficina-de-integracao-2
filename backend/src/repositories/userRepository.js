import { pool } from "../db/pool.js";

function mapUser(row) {
  return {
    id: row.id,
    firebaseUid: row.firebase_uid,
    email: row.email,
    name: row.nome,
    photoUrl: row.foto_url,
    createdAt: row.criado_em
  };
}

export function createUserRepository(db = pool) {
  return {
    async upsertFromIdentity({ uid, email, name, picture }) {
      const { rows } = await db.query(
        `INSERT INTO usuarios (firebase_uid, email, nome, foto_url)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (firebase_uid) DO UPDATE SET
           email = EXCLUDED.email,
           nome = EXCLUDED.nome,
           foto_url = COALESCE(EXCLUDED.foto_url, usuarios.foto_url),
           atualizado_em = now()
         RETURNING *`,
        [uid, email, name || email, picture ?? null]
      );

      return mapUser(rows[0]);
    },

    async findById(id) {
      const { rows } = await db.query(
        "SELECT * FROM usuarios WHERE id = $1",
        [id]
      );

      return rows[0] ? mapUser(rows[0]) : null;
    },

    async count() {
      const { rows } = await db.query(
        "SELECT COUNT(*)::int AS total FROM usuarios"
      );

      return rows[0].total;
    }
  };
}

export const userRepository = createUserRepository();
