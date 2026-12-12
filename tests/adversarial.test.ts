import { describe, expect, it } from "vitest";
import { escapeHtml, renderAppCard, renderDetalhe, urlSegura } from "../src/panel/app.js";
import { parseInventoryText } from "../src/inventory.js";
import { scoreApp } from "../src/scoring.js";
import { getGuide } from "../src/guide.js";

/**
 * Teste adversário (A21): o nome de um app vem do inventário do usuário e
 * pode conter qualquer coisa — inclusive HTML. O painel nunca pode executar
 * o que o inventário contém.
 */

const MALICIOSO = `<img src=x onerror=alert(1)>`;

describe("escapeHtml", () => {
  it("escapa os 5 caracteres perigosos", () => {
    expect(escapeHtml(`<script>alert("x")</script>`)).toBe(
      "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;",
    );
    expect(escapeHtml(`a & b 'c'`)).toBe("a &amp; b &#39;c&#39;");
    expect(escapeHtml("normal")).toBe("normal");
  });
});

describe("renderização do painel com dado hostil", () => {
  it("nome de app com <img onerror> sai como texto, nunca como tag", () => {
    const html = renderAppCard({
      id: "malicioso",
      name: MALICIOSO,
      provider: "google",
      score: 99,
      band: "Crítico",
      forgotten: true,
      daysSinceLastUse: 400,
      grantedAt: "2025-01-01",
      lastUsed: "2025-01-01",
      verifiedPublisher: false,
      scopes: [{ scope: "openid", label: "Login", weight: 5, category: "identidade", poderoso: false, conhecido: true }],
      reasons: ["Motivo com <script>alert(1)</script> dentro."],
      _guiaUrl: "https://myaccount.google.com/permissions",
    });
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<script");
    expect(html).not.toContain("onerror=");
    expect(html).toContain("&lt;img src&#61;x onerror&#61;alert(1)&gt;");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
  });

  it("detalhe do app escapa escopo, motivo e URL do guia", () => {
    const html = renderDetalhe(
      {
        id: "malicioso",
        name: `App ${MALICIOSO}`,
        provider: "google",
        score: 99,
        band: "Crítico",
        forgotten: true,
        daysSinceLastUse: 400,
        grantedAt: "2025-01-01",
        lastUsed: "2025-01-01",
        verifiedPublisher: false,
        scopes: [
          { scope: `x" onmouseover="alert(1)`, label: MALICIOSO, weight: 25, category: "desconhecido", poderoso: false, conhecido: false },
        ],
        reasons: [MALICIOSO],
      },
      getGuide("google"),
    );
    expect(html).not.toContain("<img");
    expect(html).not.toContain('onmouseover="');
    expect(html).toContain("&lt;img src&#61;x onerror&#61;alert(1)&gt;");
  });
});

describe("inventário hostil não quebra o scoring", () => {
  it("nome com HTML é pontuado normalmente, sem executar nada", () => {
    const inventory = parseInventoryText(
      JSON.stringify({
        version: 1,
        apps: [
          {
            id: "hostil",
            name: MALICIOSO,
            provider: "google",
            scopes: ["openid"],
            grantedAt: "2026-01-01",
            lastUsed: null,
            verifiedPublisher: false,
          },
        ],
      }),
    );
    const scored = scoreApp(inventory.apps[0], "2026-12-09");
    expect(scored.name).toBe(MALICIOSO);
    expect(scored.score).toBe(5 + 25 + 10 + 5);
  });

  it("JSON com __proto__ não polui protótipo (schema estrito rejeita)", () => {
    expect(() =>
      parseInventoryText(
        '{"version":1,"apps":[{"id":"a","name":"A","provider":"google","scopes":["openid"],"grantedAt":"2026-01-01","lastUsed":null,"verifiedPublisher":true,"__proto__":{"polluted":true}}]}',
      ),
    ).toThrow("Inventário inválido");
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
});

describe("urlSegura (auditoria 12/12)", () => {
  it("só https vira href; javascript:/data: são descartados", () => {
    expect(urlSegura("https://myaccount.google.com/permissions")).toContain("https://");
    expect(urlSegura("javascript:alert(1)")).toBe("");
    expect(urlSegura("data:text/html,<script>alert(1)</script>")).toBe("");
    expect(urlSegura("  JaVaScRiPt:alert(1)")).toBe("");
    expect(urlSegura(undefined)).toBe("");
  });
});
