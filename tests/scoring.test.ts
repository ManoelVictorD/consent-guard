import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { parseInventoryText, type ConsentApp } from "../src/inventory.js";
import { scoreApp, scoreInventory, riskBand, daysBetween } from "../src/scoring.js";
import { buildReport } from "../src/report.js";

const REF = "2026-12-09";

function app(overrides: Partial<ConsentApp>): ConsentApp {
  return {
    id: "teste",
    name: "App Teste",
    provider: "google",
    scopes: ["openid"],
    grantedAt: "2026-01-01",
    lastUsed: "2026-12-01",
    verifiedPublisher: true,
    ...overrides,
  };
}

describe("riskBand", () => {
  it("corta as faixas em 30/60/80", () => {
    expect(riskBand(0)).toBe("Baixo");
    expect(riskBand(29)).toBe("Baixo");
    expect(riskBand(30)).toBe("Médio");
    expect(riskBand(59)).toBe("Médio");
    expect(riskBand(60)).toBe("Alto");
    expect(riskBand(79)).toBe("Alto");
    expect(riskBand(80)).toBe("Crítico");
    expect(riskBand(100)).toBe("Crítico");
  });
});

describe("daysBetween", () => {
  it("conta dias corridos entre duas datas ISO", () => {
    expect(daysBetween("2026-12-01", "2026-12-09")).toBe(8);
    expect(daysBetween("2025-06-10", "2026-12-09")).toBe(547);
    expect(daysBetween("2026-12-09", "2026-12-09")).toBe(0);
    expect(daysBetween("2026-12-10", "2026-12-09")).toBe(0);
  });
});

describe("scoreApp", () => {
  it("app recente, verificado e só com identidade básica é Baixo", () => {
    const scored = scoreApp(app({}), REF);
    expect(scored.score).toBe(10);
    expect(scored.band).toBe("Baixo");
    expect(scored.forgotten).toBe(false);
  });

  it("escopo desconhecido recebe peso padrão e é sinalizado (fail-closed)", () => {
    const scored = scoreApp(
      app({ scopes: ["https://www.googleapis.com/auth/algum.escopo.novo"] }),
      REF,
    );
    expect(scored.score).toBe(25 + 5 + 0 + 0 + 0 + 0);
    expect(scored.scopes[0].conhecido).toBe(false);
    expect(scored.reasons.join(" ")).toContain("fora do catálogo");
  });

  it("soma de escopos tem teto de 55", () => {
    const scored = scoreApp(
      app({
        scopes: ["https://www.googleapis.com/auth/drive", "https://www.googleapis.com/auth/gmail.modify"],
        homepage: "https://exemplo.com/app",
      }),
      REF,
    );
    expect(scored.score).toBe(55);
    expect(scored.reasons.join(" ")).toContain("teto de 55");
  });

  it("dormência por faixa: 90+ dias +10, 180+ dias +20, 365+ dias +30", () => {
    expect(scoreApp(app({ lastUsed: "2026-09-01" }), REF).score).toBe(10 + 10);
    expect(scoreApp(app({ lastUsed: "2026-05-20" }), REF).score).toBe(10 + 20);
    expect(scoreApp(app({ lastUsed: "2025-06-10" }), REF).score).toBe(10 + 30);
  });

  it("sem registro de uso soma +25 e marca como esquecido", () => {
    const scored = scoreApp(app({ lastUsed: null }), REF);
    expect(scored.score).toBe(10 + 25);
    expect(scored.forgotten).toBe(true);
    expect(scored.daysSinceLastUse).toBeNull();
  });

  it("editor não verificado +10 e sem homepage +5", () => {
    const scored = scoreApp(app({ verifiedPublisher: false }), REF);
    // openid (5) + dormência 0 + editor não verificado (10) + sem homepage (5) = 20
    expect(scored.score).toBe(20);
  });

  it("esquecido com poder de escrita soma +10 extra", () => {
    const scored = scoreApp(
      app({
        scopes: ["https://www.googleapis.com/auth/drive"],
        lastUsed: "2025-06-10",
        verifiedPublisher: false,
      }),
      REF,
    );
    // 50 (escopo) + 30 (dormência) + 10 (editor) + 5 (sem homepage) + 10 (esquecido com poder) = 105 -> teto 100
    expect(scored.score).toBe(100);
    expect(scored.band).toBe("Crítico");
  });

  it("esquecido só com leitura NÃO soma o bônus de poder", () => {
    const scored = scoreApp(
      app({
        scopes: ["https://www.googleapis.com/auth/gmail.readonly"],
        lastUsed: "2026-05-20",
      }),
      REF,
    );
    // gmail.readonly (30) + dormência 203 dias (20) + sem homepage (5) = 55
    expect(scored.score).toBe(55);
  });

  it("pontuação total tem teto de 100", () => {
    const scored = scoreApp(
      app({
        scopes: ["admin:org", "delete_repo"],
        provider: "github",
        lastUsed: "2025-01-10",
        verifiedPublisher: false,
      }),
      REF,
    );
    expect(scored.score).toBe(100);
  });
});

describe("scoreInventory", () => {
  it("ordena por risco decrescente e desempata por nome", () => {
    const apps = scoreInventory(
      [
        app({ id: "b", name: "Beta", scopes: ["openid"] }),
        app({ id: "a", name: "Alfa", scopes: ["https://www.googleapis.com/auth/drive"] }),
        app({ id: "c", name: "Gama", scopes: ["openid"] }),
      ],
      REF,
    );
    expect(apps.map((item) => item.id)).toEqual(["a", "b", "c"]);
  });
});

describe("inventário de exemplo", () => {
  it("o relatório gerado é idêntico ao examples/report.example.json", async () => {
    const inventoryText = await readFile(
      new URL("../examples/inventory.example.json", import.meta.url),
      "utf-8",
    );
    const expectedText = await readFile(
      new URL("../examples/report.example.json", import.meta.url),
      "utf-8",
    );
    const inventory = parseInventoryText(inventoryText);
    const report = buildReport(inventory, new Date("2026-12-09T05:00:00.000Z"));
    expect(report).toEqual(JSON.parse(expectedText));
  });

  it("resumo do exemplo: 12 apps, 7 esquecidos, 4 críticos, 5 críticos+altos", async () => {
    const inventoryText = await readFile(
      new URL("../examples/inventory.example.json", import.meta.url),
      "utf-8",
    );
    const report = buildReport(parseInventoryText(inventoryText), new Date("2026-12-09T05:00:00.000Z"));
    expect(report.summary.total).toBe(12);
    expect(report.summary.forgotten).toBe(7);
    expect(report.summary.byBand).toEqual({ Baixo: 1, Médio: 6, Alto: 1, Crítico: 4 });
    expect(report.summary.byProvider).toEqual({ google: 5, microsoft: 3, github: 4 });
    expect(report.summary.criticalAndHigh).toBe(5);
    expect(report.summary.withWritePower).toBe(7);
  });
});
