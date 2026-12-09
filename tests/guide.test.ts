import { describe, expect, it } from "vitest";
import { REVOCATION_GUIDES, getGuide } from "../src/guide.js";
import { PROVIDERS } from "../src/catalog.js";

describe("guias de revogação", () => {
  it("existe guia para os 3 provedores", () => {
    expect(Object.keys(REVOCATION_GUIDES).sort()).toEqual([...PROVIDERS].sort());
    for (const provider of PROVIDERS) {
      expect(getGuide(provider).provider).toBe(provider);
    }
  });

  it("toda URL é https e aponta para o domínio oficial do provedor", () => {
    const hosts: Record<string, string> = {
      google: "myaccount.google.com",
      microsoft: "account.microsoft.com",
      github: "github.com",
    };
    for (const provider of PROVIDERS) {
      const guide = getGuide(provider);
      const url = new URL(guide.url);
      expect(url.protocol).toBe("https:");
      expect(url.hostname).toBe(hosts[provider]);
    }
  });

  it("cada guia tem ao menos 4 passos e ao menos 1 orientação pós-revogação", () => {
    for (const provider of PROVIDERS) {
      const guide = getGuide(provider);
      expect(guide.steps.length).toBeGreaterThanOrEqual(4);
      expect(guide.after.length).toBeGreaterThanOrEqual(1);
      for (const step of guide.steps) expect(step.length).toBeGreaterThan(10);
    }
  });

  it("o guia da Microsoft cita o device-code (trocar a senha não basta)", () => {
    const guide = getGuide("microsoft");
    expect(guide.after.join(" ")).toContain("device-code");
  });

  it("nenhum passo pede senha, token ou credencial", () => {
    for (const provider of PROVIDERS) {
      const guide = getGuide(provider);
      const texto = [...guide.steps, ...guide.after].join(" ").toLowerCase();
      expect(texto).not.toContain("cole seu token");
      expect(texto).not.toContain("digite sua senha");
      expect(texto).not.toContain("informe sua senha");
    }
  });
});
