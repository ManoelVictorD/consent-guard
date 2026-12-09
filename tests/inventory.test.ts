import { describe, expect, it } from "vitest";
import { parseInventoryText, MAX_INVENTORY_BYTES } from "../src/inventory.js";

function validApp(overrides: Record<string, unknown> = {}) {
  return {
    id: "app-1",
    name: "App Um",
    provider: "google",
    scopes: ["openid"],
    grantedAt: "2026-01-01",
    lastUsed: "2026-12-01",
    verifiedPublisher: true,
    ...overrides,
  };
}

function inventory(apps: unknown[]) {
  return JSON.stringify({ version: 1, apps });
}

describe("parseInventoryText", () => {
  it("aceita inventário válido mínimo", () => {
    const parsed = parseInventoryText(inventory([validApp()]));
    expect(parsed.apps).toHaveLength(1);
    expect(parsed.apps[0].provider).toBe("google");
  });

  it("aceita lastUsed null e homepage https opcional", () => {
    const parsed = parseInventoryText(
      inventory([validApp({ lastUsed: null, homepage: "https://exemplo.com/app" })]),
    );
    expect(parsed.apps[0].lastUsed).toBeNull();
    expect(parsed.apps[0].homepage).toBe("https://exemplo.com/app");
  });

  it("rejeita JSON inválido", () => {
    expect(() => parseInventoryText("{não json")).toThrow("não é um JSON válido");
  });

  it("rejeita provedor desconhecido", () => {
    expect(() => parseInventoryText(inventory([validApp({ provider: "facebook" })]))).toThrow(
      "Inventário inválido",
    );
  });

  it("rejeita data inválida e lastUsed anterior a grantedAt", () => {
    expect(() => parseInventoryText(inventory([validApp({ grantedAt: "2026-13-40" })]))).toThrow(
      "Inventário inválido",
    );
    expect(() =>
      parseInventoryText(inventory([validApp({ grantedAt: "2026-06-01", lastUsed: "2026-01-01" })])),
    ).toThrow("lastUsed não pode ser anterior a grantedAt");
  });

  it("rejeita ids duplicados", () => {
    expect(() =>
      parseInventoryText(inventory([validApp(), validApp({ name: "Outro" })])),
    ).toThrow("ids de app duplicados");
  });

  it("rejeita campo extra (schema estrito)", () => {
    expect(() => parseInventoryText(inventory([validApp({ token: "segredo" })]))).toThrow(
      "Inventário inválido",
    );
  });

  it("rejeita homepage http (só https)", () => {
    expect(() => parseInventoryText(inventory([validApp({ homepage: "http://exemplo.com" })]))).toThrow(
      "Inventário inválido",
    );
  });

  it("rejeita inventário vazio e acima de 500 apps", () => {
    expect(() => parseInventoryText(inventory([]))).toThrow("Inventário inválido");
    const many = Array.from({ length: 501 }, (_, i) => validApp({ id: `app-${i}` }));
    expect(() => parseInventoryText(inventory(many))).toThrow("Inventário inválido");
  });

  it("rejeita mais de 50 escopos por app e escopo gigante", () => {
    const scopes = Array.from({ length: 51 }, (_, i) => `escopo-${i}`);
    expect(() => parseInventoryText(inventory([validApp({ scopes })]))).toThrow("Inventário inválido");
    expect(() => parseInventoryText(inventory([validApp({ scopes: ["x".repeat(201)] })]))).toThrow(
      "Inventário inválido",
    );
  });

  it("rejeita arquivo acima de 1 MB", () => {
    const big = `{"version":1,"apps":[]}`.padEnd(MAX_INVENTORY_BYTES + 1, " ");
    expect(() => parseInventoryText(big)).toThrow("maior que o limite de 1 MB");
  });

  it("rejeita id com caractere inválido e nome vazio", () => {
    expect(() => parseInventoryText(inventory([validApp({ id: "App Um!" })]))).toThrow(
      "Inventário inválido",
    );
    expect(() => parseInventoryText(inventory([validApp({ name: "" })]))).toThrow("Inventário inválido");
  });
});
