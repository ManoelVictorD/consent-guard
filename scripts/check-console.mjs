#!/usr/bin/env node
/**
 * Verificação REAL do console do painel (regra 24 / baseline A39).
 *
 * Sobe o servidor do painel, abre no Chromium headless (headless shell já
 * instalado em ~/.cache/ms-playwright, qualquer revisão — o CI instala a
 * revisão dele), coleta TODAS as mensagens de console
 * de qualquer nível + erros de página + requisições que falharam, e interage
 * com o painel (busca, filtro, abrir detalhe). O console tem que estar
 * TOTALMENTE silencioso: zero mensagens. Uma mensagem informativa também é
 * falha. Sai com código 1 se houver qualquer mensagem.
 *
 * Uso: npm run check:console   (depois de npm run build)
 * Variável: CONSENT_GUARD_CHROMIUM (caminho do binário; sem ela, procura
 * no cache do Playwright).
 */
import { chromium } from "playwright-core";
import { existsSync, readdirSync } from "node:fs";
import { homedir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { startPanelServer } from "../dist/serve.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/** Localiza o headless shell (ou o chromium completo) no cache do
 * Playwright, qualquer revisão — o CI instala a revisão dele (mesmo
 * padrão do reforma-mcp). */
function encontraChrome() {
  if (process.env.CONSENT_GUARD_CHROMIUM !== undefined && process.env.CONSENT_GUARD_CHROMIUM !== "") {
    return process.env.CONSENT_GUARD_CHROMIUM;
  }
  const cache = join(homedir(), ".cache/ms-playwright");
  if (!existsSync(cache)) return undefined;
  for (const entrada of readdirSync(cache)) {
    const candidatos = [
      join(cache, entrada, "chrome-headless-shell-linux64/chrome-headless-shell"),
      join(cache, entrada, "chrome-linux/headless_shell"),
      join(cache, entrada, "chrome-linux/chrome"),
    ];
    for (const c of candidatos) {
      if (existsSync(c)) return c;
    }
  }
  return undefined;
}

const executablePath = encontraChrome();

if (!existsSync(join(root, "dist", "panel", "index.html"))) {
  console.error("Painel não construído. Rode `npm run build` antes de `npm run check:console`.");
  process.exit(1);
}
if (executablePath === undefined || !existsSync(executablePath)) {
  console.error("Chromium headless shell não encontrado no cache do Playwright (~/.cache/ms-playwright).");
  console.error("Defina CONSENT_GUARD_CHROMIUM com o caminho do binário.");
  process.exit(1);
}

const { url, close } = await startPanelServer({
  panelDir: join(root, "dist", "panel"),
  reportPath: join(root, "examples", "report.example.json"),
  port: 0,
});

const messages = [];
const browser = await chromium.launch({ executablePath, args: ["--no-sandbox"] });
try {
  const page = await browser.newPage();
  page.on("console", (msg) => messages.push(`console.${msg.type()}: ${msg.text()}`));
  page.on("pageerror", (error) => messages.push(`pageerror: ${error.message}`));
  page.on("requestfailed", (request) => messages.push(`requestfailed: ${request.url()}`));

  await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForSelector(".app-card", { timeout: 10000 });
  // Interação básica: busca, filtro por faixa, abrir o detalhe de um app.
  await page.fill("#filtro-busca", "Backup");
  await page.waitForTimeout(300);
  await page.fill("#filtro-busca", "");
  await page.selectOption("#filtro-faixa", "Crítico");
  await page.waitForTimeout(300);
  await page.selectOption("#filtro-faixa", "");
  await page.click(".app-card .btn-detalhe >> nth=0");
  await page.waitForTimeout(300);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
} finally {
  await browser.close();
  await close();
}

console.info(`CONSOLE MESSAGES: ${messages.length}`);
// CWE-117 (passada 4, 11/12/2026): a mensagem vem do console da PÁGINA
// (dado não confiável) — \r/\n forjam linhas no log do CI.
for (const message of messages) console.info(`- ${String(message).replace(/[\r\n]/g, ' ')}`);
if (messages.length > 0) {
  console.error("FALHA: o console do painel não está silencioso (regra 24 / A39).");
  process.exit(1);
}
console.info("OK: console totalmente silencioso (zero mensagens).");
