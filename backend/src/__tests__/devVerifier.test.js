import { describe, expect, it } from "vitest";
import { verifyDevToken } from "../auth/devVerifier.js";

describe("verifyDevToken", () => {
  it("monta a identidade a partir do token dev", () => {
    const identity = verifyDevToken(
      `dev:uid-local:${encodeURIComponent("dev@example.com")}:${encodeURIComponent(
        "Dev Local"
      )}`
    );

    expect(identity).toEqual({
      uid: "uid-local",
      email: "dev@example.com",
      name: "Dev Local",
      picture: null
    });
  });

  it("usa o email como nome quando o nome não é informado", () => {
    const identity = verifyDevToken("dev:uid-local:dev@example.com");

    expect(identity.name).toBe("dev@example.com");
  });

  it("rejeita token com prefixo inválido", () => {
    expect(() => verifyDevToken("outro:uid:email")).toThrow(
      "Token de desenvolvimento inválido"
    );
  });

  it("rejeita token incompleto", () => {
    expect(() => verifyDevToken("dev:uid-local:")).toThrow(
      "Token de desenvolvimento incompleto"
    );
  });
});
