import { readFile } from "node:fs/promises";
import { config } from "../config.js";

export async function loadCredential({
  serviceAccountPath = config.firebaseServiceAccountPath,
  fs = { readFile }
} = {}) {
  const { cert, applicationDefault } = await import("firebase-admin/app");

  if (serviceAccountPath) {
    const raw = await fs.readFile(serviceAccountPath, "utf8");
    return cert(JSON.parse(raw));
  }

  return applicationDefault();
}

export function createFirebaseTokenVerifier({
  getAuthClient = async () => {
    const { initializeApp, getApps } = await import("firebase-admin/app");
    const { getAuth } = await import("firebase-admin/auth");

    const credential = await loadCredential();
    const app = getApps()[0] ?? initializeApp({ credential });

    return getAuth(app);
  }
} = {}) {
  let cachedAuth = null;

  return async function verifyFirebaseToken(token) {
    if (!cachedAuth) {
      try {
        cachedAuth = await getAuthClient();
      } catch (cause) {
        const error = new Error(
          "Autenticação do Firebase não está configurada neste ambiente."
        );
        error.status = 503;
        error.code = "AUTH_UNAVAILABLE";
        error.cause = cause;
        throw error;
      }
    }

    let decoded;

    try {
      decoded = await cachedAuth.verifyIdToken(token);
    } catch (cause) {
      const error = new Error("Token de autenticação inválido ou expirado.");
      error.status = 401;
      error.code = "UNAUTHENTICATED";
      error.cause = cause;
      throw error;
    }

    return {
      uid: decoded.uid,
      email: decoded.email ?? `${decoded.uid}@firebase.local`,
      name: decoded.name ?? decoded.email ?? "Usuário MoveCode",
      picture: decoded.picture ?? null
    };
  };
}

export const verifyFirebaseToken = createFirebaseTokenVerifier();
