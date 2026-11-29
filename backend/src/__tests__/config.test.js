import { describe, expect, it } from "vitest";
import { config, toBoolean, toOriginList } from "../config.js";

describe("configuração", () => {
  it("interpreta booleanos de ambiente", () => {
    expect(toBoolean(undefined)).toBe(false);
    expect(toBoolean("TRUE")).toBe(true);
    expect(toBoolean("true")).toBe(true);
    expect(toBoolean("nao")).toBe(false);
    expect(toBoolean("", true)).toBe(true);
  });

  it("converte a lista de origens em array limpo", () => {
    expect(toOriginList("http://a , http://b ,, ")).toEqual([
      "http://a",
      "http://b"
    ]);
    expect(toOriginList(undefined)).toEqual([]);
  });

  it("expõe os valores derivados do ambiente", () => {
    expect(typeof config.port).toBe("number");
    expect(Number.isInteger(config.port)).toBe(true);
    expect(typeof config.allowDevAuth).toBe("boolean");
    expect(Array.isArray(config.corsOrigins)).toBe(true);
    expect(config.corsOrigins.length).toBeGreaterThan(0);
    expect(config.nodeEnv).toBe("test");
    expect(config.isTest).toBe(true);
  });
});
