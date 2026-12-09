import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { parseInventoryText } from "../src/inventory.js";
import { buildMarkdownReport, buildReport } from "../src/report.js";

describe("buildReport / buildMarkdownReport", () => {
  it("relatório Markdown traz resumo, apps e guias", async () => {
    const inventoryText = await readFile(
      new URL("../examples/inventory.example.json", import.meta.url),
      "utf-8",
    );
    const report = buildReport(parseInventoryText(inventoryText), new Date("2026-12-09T05:00:00.000Z"));
    const md = buildMarkdownReport(report);
    expect(md).toContain("# Relatório consent-guard");
    expect(md).toContain("Apps auditados:** 12");
    expect(md).toContain("Backup Fotos 2023");
    expect(md).toContain("https://myaccount.google.com/permissions");
    expect(md).toContain("https://account.microsoft.com/privacy/app-access");
    expect(md).toContain("https://github.com/settings/applications");
    expect(md).toContain("Limites honestos");
  });

  it("apps do relatório vêm ordenados por risco decrescente", async () => {
    const inventoryText = await readFile(
      new URL("../examples/inventory.example.json", import.meta.url),
      "utf-8",
    );
    const report = buildReport(parseInventoryText(inventoryText), new Date("2026-12-09T05:00:00.000Z"));
    const scores = report.apps.map((app) => app.score);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
    expect(report.apps[0].name).toBe("Backup Fotos 2023");
    expect(report.apps[report.apps.length - 1].name).toBe("Gist Saver");
  });

  it("o relatório não contém token, senha ou credencial", async () => {
    const inventoryText = await readFile(
      new URL("../examples/inventory.example.json", import.meta.url),
      "utf-8",
    );
    const report = buildReport(parseInventoryText(inventoryText), new Date("2026-12-09T05:00:00.000Z"));
    const text = JSON.stringify(report).toLowerCase();
    expect(text).not.toContain("token");
    expect(text).not.toContain("password");
    expect(text).not.toContain("secret");
    expect(text).not.toContain("credential");
  });
});
