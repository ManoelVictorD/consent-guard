import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startPanelServer } from "../src/serve.js";

// ESP-11 (OWASP WSTG-CLNT-07), 2026-12-26: o painel local serve o
// relatório de consentimentos só para a própria origem. Origem
// estranha, nula e parecida nunca são refletidas em
// Access-Control-Allow-Origin e credencial nunca é liberada, mesmo
// com o Host local correto.
let baseUrl = "";
let closeServer: () => Promise<void> = async () => {};
let tempDir = "";

beforeAll(async () => {
  tempDir = await mkdtemp(join(tmpdir(), "consent-guard-cors-"));
  await writeFile(join(tempDir, "index.html"), "<!doctype html><title>Painel</title>", "utf-8");
  const reportPath = join(tempDir, "report.json");
  await writeFile(reportPath, JSON.stringify({ tool: "consent-guard" }), "utf-8");
  const started = await startPanelServer({ panelDir: tempDir, reportPath, port: 0 });
  baseUrl = started.url;
  closeServer = started.close;
});

afterAll(async () => {
  await closeServer();
  await rm(tempDir, { recursive: true, force: true });
});

describe("CORS do painel local (ESP-11)", () => {
  it.each([
    "https://site-estranho.example",
    "null",
    "http://127.0.0.1.evil.example",
    "http://localhost.evil.example",
  ])("origem %s não é refletida nem ganha credencial", async (origin) => {
    const res = await fetch(`${baseUrl}/api/report`, { headers: { origin } });
    expect(res.headers.get("access-control-allow-origin")).not.toBe(origin);
    expect(res.headers.get("access-control-allow-origin")).not.toBe("*");
    expect(res.headers.get("access-control-allow-credentials")).not.toBe("true");
  });
});
