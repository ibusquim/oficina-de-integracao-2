export function verifyDevToken(token) {
  const parts = String(token).split(":");

  if (parts.length < 3 || parts[0] !== "dev") {
    const error = new Error(
      "Token de desenvolvimento inválido. Use o formato dev:<uid>:<email>:<nome>."
    );
    error.status = 401;
    error.code = "UNAUTHENTICATED";
    throw error;
  }

  const [, uid, rawEmail, rawName] = parts;
  const email = decodeURIComponent(rawEmail);
  const name = rawName ? decodeURIComponent(rawName) : email;

  if (!uid || !email) {
    const error = new Error("Token de desenvolvimento incompleto.");
    error.status = 401;
    error.code = "UNAUTHENTICATED";
    throw error;
  }

  return { uid, email, name, picture: null };
}
