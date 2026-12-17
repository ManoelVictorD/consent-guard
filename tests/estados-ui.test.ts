// @vitest-environment jsdom
/**
 * Estados de UI (A95/F75, fechamento 17/12/2026): carregando (loading do
 * relatório com role=status), vazio (empty: filtro sem app, com próxima
 * ação) e erro (error de carga com role=alert e botão de recuperação) —
 * painel real (index.html + app.js), fetch mockado.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

const html = readFileSync(join(process.cwd(), "src/panel/index.html"), "utf8");
const exemplo = JSON.parse(
  readFileSync(join(process.cwd(), "examples/report.example.json"), "utf8"),
) as unknown;

async function montar(fetchImpl: unknown) {
  document.documentElement.innerHTML = html
    .replace(/<!DOCTYPE html>/i, "")
    .replace(/<html[^>]*>|<\/html>/gi, "");
  vi.stubGlobal("fetch", fetchImpl);
  // app.js (módulo) registra DOMContentLoaded; importamos e disparamos.
  vi.resetModules();
  // @ts-expect-error painel JS sem tipos
  await import("../src/panel/app.js");
  document.dispatchEvent(new Event("DOMContentLoaded"));
  await new Promise((r) => setTimeout(r, 30));
}

afterEach(() => vi.unstubAllGlobals());

describe("estados de UI", () => {
  it("carregando: anuncia loading enquanto busca o relatório", async () => {
    await montar(() => new Promise(() => undefined));
    const carregando = document.getElementById("estado-carregando");
    expect(carregando?.textContent).toContain("Carregando o relatório");
    expect(carregando?.hidden).toBe(false);
  });

  it("vazio: busca sem resultado mostra estado vazio", async () => {
    await montar(async () => ({ ok: true, json: async () => exemplo }));
    const busca = document.getElementById("filtro-busca") as HTMLInputElement;
    busca.value = "app-que-nao-existe-xyz";
    busca.dispatchEvent(new Event("input"));
    expect(document.getElementById("apps")?.textContent).toContain("Nenhum app corresponde");
  });

  it("erro: falha de carga mostra role=alert com recuperação", async () => {
    await montar(async () => { throw new Error("sem API"); });
    const alerta = document.getElementById("alerta");
    expect(alerta?.hidden).toBe(false);
    expect(alerta?.getAttribute("role")).toBe("alert");
    expect(document.getElementById("alerta-tentar")?.textContent).toContain("Tentar de novo");
  });
});
