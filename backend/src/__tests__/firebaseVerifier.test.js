import { describe, expect, it, vi } from "vitest";
import {
  createFirebaseTokenVerifier,
  loadCredential
} from "../auth/firebaseVerifier.js";

describe("createFirebaseTokenVerifier", () => {
  it("converte o token decodificado em identidade da aplicação", async () => {
    const verifyIdToken = vi.fn().mockResolvedValue({
      uid: "uid-firebase",
      email: "aluno@gmail.com",
      name: "Aluno Google",
      picture: "https://exemplo/foto.png"
    });

    const verifyToken = createFirebaseTokenVerifier({
      getAuthClient: async () => ({ verifyIdToken })
    });

    const identity = await verifyToken("token-valido");

    expect(verifyIdToken).toHaveBeenCalledWith("token-valido");
    expect(identity).toEqual({
      uid: "uid-firebase",
      email: "aluno@gmail.com",
      name: "Aluno Google",
      picture: "https://exemplo/foto.png"
    });
  });

  it("aplica valores padrão quando o provedor não envia dados", async () => {
    const verifyToken = createFirebaseTokenVerifier({
      getAuthClient: async () => ({
        verifyIdToken: async () => ({ uid: "uid-sem-dados" })
      })
    });

    const identity = await verifyToken("token-valido");

    expect(identity.email).toBe("uid-sem-dados@firebase.local");
    expect(identity.name).toBe("Usuário MoveCode");
    expect(identity.picture).toBeNull();
  });

  it("usa o email como nome quando não há displayName", async () => {
    const verifyToken = createFirebaseTokenVerifier({
      getAuthClient: async () => ({
        verifyIdToken: async () => ({ uid: "uid-2", email: "sem.nome@example.com" })
      })
    });

    const identity = await verifyToken("token-valido");

    expect(identity.name).toBe("sem.nome@example.com");
  });

  it("reaproveita o cliente de autenticação entre chamadas", async () => {
    const getAuthClient = vi.fn().mockResolvedValue({
      verifyIdToken: async () => ({ uid: "uid-cache" })
    });

    const verifyToken = createFirebaseTokenVerifier({ getAuthClient });

    await verifyToken("token-1");
    await verifyToken("token-2");

    expect(getAuthClient).toHaveBeenCalledTimes(1);
  });

  it("informa indisponibilidade sem expor caminhos internos", async () => {
    const verifyToken = createFirebaseTokenVerifier({
      getAuthClient: async () => {
        throw new Error(
          "ENOENT: no such file or directory, open 'secrets/firebase-service-account.json'"
        );
      }
    });

    const error = await verifyToken("token-qualquer").catch((cause) => cause);

    expect(error.status).toBe(503);
    expect(error.code).toBe("AUTH_UNAVAILABLE");
    expect(error.message).toBe(
      "Autenticação do Firebase não está configurada neste ambiente."
    );
    expect(error.message).not.toContain("secrets");
  });

  it("traduz falha do provedor em erro 401", async () => {
    const verifyToken = createFirebaseTokenVerifier({
      getAuthClient: async () => ({
        verifyIdToken: async () => {
          throw new Error("token expirado");
        }
      })
    });

    await expect(verifyToken("token-expirado")).rejects.toMatchObject({
      status: 401,
      code: "UNAUTHENTICATED",
      message: "Token de autenticação inválido ou expirado."
    });
  });
});

describe("loadCredential", () => {
  it("lê a service account informada e valida o conteúdo", async () => {
    const fs = {
      readFile: vi.fn().mockResolvedValue(JSON.stringify({}))
    };

    await expect(
      loadCredential({ serviceAccountPath: "./secrets/fake.json", fs })
    ).rejects.toThrow();

    expect(fs.readFile).toHaveBeenCalledWith("./secrets/fake.json", "utf8");
  });
});
