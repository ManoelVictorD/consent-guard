/**
 * Servidor local do painel — consent-guard.
 *
 * Serve SOMENTE em 127.0.0.1 (nunca expõe o painel na rede), somente GET,
 * com headers de segurança em todas as respostas (A7 — CSP por header;
 * frame-ancestors nunca vai para <meta>, regra A39).
 *
 * Proteções:
 * - path traversal: o caminho pedido é resolvido dentro da pasta do painel
 *   e recusado fora dela (403 genérico, sem detalhe — A8);
 * - só extensões .html/.css/.js/.txt são servidas (o .txt é o security.txt, A50); resto é 404;
 * - /api/report serve o relatório JSON com no-store;
 * - qualquer método diferente de GET é 405;
 * - header Host só localhost/127.0.0.1 (anti DNS-rebinding — auditoria
 *   13/12: sem isso, um site malicioso com DNS rebinding lia o
 *   /api/report do operador);
 * - timeout de socket de 30 s (A20).
 */
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, resolve, extname, sep } from "node:path";

export const SECURITY_HEADERS: Record<string, string> = {
  "content-security-policy":
    "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "no-referrer",
  "permissions-policy": "camera=(), microphone=(), geolocation=(), payment=()",
  "cross-origin-opener-policy": "same-origin",
  "cache-control": "no-store",
};

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};

export interface ServeOptions {
  panelDir: string;
  reportPath: string;
  port: number;
  host?: string;
}

export function resolvePanelPath(panelDir: string, requestPath: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(requestPath);
  } catch {
    // URI malformada (ex.: "%zz") é entrada inválida, não erro interno:
    // devolve null e o handler responde 404 genérico (A8/A10).
    return null;
  }
  const relative = decoded === "/" ? "index.html" : decoded.replace(/^\//, "");
  const resolved = resolve(join(panelDir, relative));
  const base = resolve(panelDir) + sep;
  if (!resolved.startsWith(base)) return null;
  if (!Object.prototype.hasOwnProperty.call(MIME_TYPES, extname(resolved))) return null;
  return resolved;
}

export function createPanelServer(options: ServeOptions) {
  const host = options.host ?? "127.0.0.1";
  const server = createServer(async (req: IncomingMessage, res: ServerResponse) => {
    try {
      for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
        res.setHeader(name, value);
      }
      const hostHeader = (req.headers.host ?? "").toLowerCase();
      const hostname = hostHeader.startsWith("[")
        ? hostHeader.slice(0, hostHeader.indexOf("]") + 1)
        : hostHeader.split(":")[0];
      if (hostname !== "127.0.0.1" && hostname !== "localhost" && hostname !== "[::1]") {
        res.writeHead(403, { "content-type": "text/plain; charset=utf-8" });
        res.end("Host não permitido.");
        return;
      }
      if (req.method !== "GET") {
        res.writeHead(405, { "content-type": "text/plain; charset=utf-8" });
        res.end("Método não permitido.");
        return;
      }
      const url = new URL(req.url ?? "/", `http://${host}:${options.port}`);

      if (url.pathname === "/api/report") {
        let reportText: string;
        try {
          reportText = await readFile(options.reportPath, "utf-8");
          JSON.parse(reportText);
        } catch {
          res.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
          res.end("Relatório indisponível.");
          return;
        }
        res.writeHead(200, { "content-type": MIME_TYPES[".json"] });
        res.end(reportText);
        return;
      }

      if (url.pathname === "/api/health") {
        res.writeHead(200, { "content-type": MIME_TYPES[".json"] });
        res.end(JSON.stringify({ status: "ok", tool: "consent-guard" }));
        return;
      }

      const filePath = resolvePanelPath(options.panelDir, url.pathname);
      if (filePath === null || !existsSync(filePath)) {
        res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
        res.end("Não encontrado.");
        return;
      }
      const body = await readFile(filePath);
      res.writeHead(200, { "content-type": MIME_TYPES[extname(filePath)] });
      res.end(body);
    } catch {
      // A8 — erro genérico, sem detalhe interno.
      if (!res.headersSent) {
        res.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
      }
      res.end("Erro interno.");
    }
  });
  server.timeout = 30_000;
  return server;
}

export async function startPanelServer(
  options: ServeOptions,
): Promise<{ url: string; close: () => Promise<void> }> {
  const server = createPanelServer(options);
  await new Promise<void>((resolvePromise, rejectPromise) => {
    server.once("error", rejectPromise);
    server.listen(options.port, options.host ?? "127.0.0.1", () => resolvePromise());
  });
  const address = server.address();
  const port = typeof address === "object" && address !== null ? address.port : options.port;
  return {
    url: `http://127.0.0.1:${port}`,
    close: () =>
      new Promise<void>((resolvePromise) => {
        server.close(() => resolvePromise());
      }),
  };
}
