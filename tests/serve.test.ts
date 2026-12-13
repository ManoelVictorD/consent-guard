import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startPanelServer, SECURITY_HEADERS } from "../src/serve.js";
import { request } from "node:http";

let baseUrl = "";
let closeServer: () => Promise<void> = async () => {};
let tempDir = "";

beforeAll(async () => {
  tempDir = await mkdtemp(join(tmpdir(), "consent-guard-panel-"));
  await writeFile(join(tempDir, "index.html"), "<!doctype html><title>Teste</title>", "utf-8");
  await writeFile(join(tempDir, "app.js"), "console.log('nunca deve aparecer');", "utf-8");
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

describe("servidor do painel", () => {
  it("serve o painel com os headers de segurança (CSP por header, frame-ancestors)", async () => {
    const res = await fetch(`${baseUrl}/`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/html");
    expect(res.headers.get("content-security-policy")).toBe(SECURITY_HEADERS["content-security-policy"]);
    expect(res.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    expect(res.headers.get("x-frame-options")).toBe("DENY");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    expect(res.headers.get("permissions-policy")).toContain("camera=()");
    expect(res.headers.get("cross-origin-opener-policy")).toBe("same-origin");
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("serve /api/report como JSON e /api/health como ok", async () => {
    const report = await fetch(`${baseUrl}/api/report`);
    expect(report.status).toBe(200);
    expect(report.headers.get("content-type")).toContain("application/json");
    expect(await report.json()).toEqual({ tool: "consent-guard" });
    const health = await fetch(`${baseUrl}/api/health`);
    expect(health.status).toBe(200);
    expect(await health.json()).toEqual({ status: "ok", tool: "consent-guard" });
  });

  it("bloqueia path traversal (URL-encoded e direto)", async () => {
    for (const path of [
      "/..%2f..%2fetc%2fpasswd",
      "/%2e%2e/%2e%2e/etc/passwd",
      "/../package.json",
      "/..\\..\\windows\\system32",
    ]) {
      const res = await fetch(`${baseUrl}${path}`);
      expect([400, 403, 404]).toContain(res.status);
      expect(await res.text()).not.toContain("root:");
    }
  });

  it("recusa extensão não permitida e caminho inexistente com 404 genérico", async () => {
    const res = await fetch(`${baseUrl}/segredo.txt`);
    expect(res.status).toBe(404);
    expect(await res.text()).toBe("Não encontrado.");
    const missing = await fetch(`${baseUrl}/nao-existe.html`);
    expect(missing.status).toBe(404);
  });

  it("recusa método diferente de GET com 405", async () => {
    const res = await fetch(`${baseUrl}/`, { method: "POST", body: "{}" });
    expect(res.status).toBe(405);
  });

  it("recusa Host forjado (anti DNS-rebinding, auditoria 13/12)", async () => {
    const url = new URL(baseUrl);
    const status = await new Promise<number>((resolvePromise, rejectPromise) => {
      const req = request(
        { host: url.hostname, port: url.port, path: "/api/report", headers: { host: "evil.example" } },
        (res) => { res.resume(); resolvePromise(res.statusCode ?? 0); },
      );
      req.on("error", rejectPromise);
      req.end();
    });
    expect(status).toBe(403);
  });

  it("serve .js com o content-type correto", async () => {
    const res = await fetch(`${baseUrl}/app.js`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/javascript");
  });
});
