import { createApp } from "../../app.js";

export function createTestApp() {
  const verifyToken = async (token) => {
    const parts = String(token).split(":");

    if (parts.length < 3 || parts[0] !== "test") {
      const error = new Error("Token de teste inválido.");
      error.status = 401;
      error.code = "UNAUTHENTICATED";
      throw error;
    }

    const [, uid, rawEmail, rawName] = parts;

    return {
      uid,
      email: decodeURIComponent(rawEmail),
      name: rawName ? decodeURIComponent(rawName) : "Usuário de Teste",
      picture: null
    };
  };

  const app = createApp({ verifyToken });

  function auth(uid = "uid-teste-1", email = "usuario1@example.com") {
    return `Bearer test:${uid}:${encodeURIComponent(email)}:${encodeURIComponent(
      "Usuário de Teste"
    )}`;
  }

  return { app, auth };
}
