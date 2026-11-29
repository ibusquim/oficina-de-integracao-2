import { config } from "../config.js";
import { verifyDevToken } from "./devVerifier.js";
import { verifyFirebaseToken } from "./firebaseVerifier.js";

export function createTokenVerifier({
  allowDevAuth = config.allowDevAuth
} = {}) {
  return async function verifyToken(token) {
    if (typeof token !== "string" || token.trim() === "") {
      const error = new Error("Token de autenticação ausente.");
      error.status = 401;
      error.code = "UNAUTHENTICATED";
      throw error;
    }

    if (token.startsWith("dev:")) {
      if (!allowDevAuth) {
        const error = new Error(
          "Autenticação de desenvolvimento desabilitada neste ambiente."
        );
        error.status = 403;
        error.code = "FORBIDDEN";
        throw error;
      }

      return verifyDevToken(token);
    }

    return verifyFirebaseToken(token);
  };
}
