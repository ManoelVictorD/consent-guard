#!/usr/bin/env node
/**
 * CLI do consent-guard.
 *
 * Comandos:
 *   init    — cria um inventário de exemplo para preencher
 *   audit   — lê o inventário, pontua o risco e gera o relatório (JSON + MD)
 *   serve   — serve o painel web local (só 127.0.0.1) com o relatório
 *   guide   — mostra o passo a passo de revogação de um provedor
 *
 * Somente leitura: o CLI nunca se conecta a nenhuma conta e nunca pede
 * senha, token ou credencial. Erros são genéricos, sem stack trace (A8).
 */
import { Command } from "commander";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readInventoryFile } from "./inventory.js";
import { buildMarkdownReport, buildReport, TOOL_VERSION } from "./report.js";
import { getGuide, REVOCATION_GUIDES } from "./guide.js";
import { startPanelServer } from "./serve.js";
import { PROVIDERS, PROVIDER_LABELS, type Provider } from "./catalog.js";

const program = new Command();
program
  .name("consent-guard")
  .description(
    "Auditoria de consentimentos OAuth (Google/Microsoft/GitHub) com pontuação de risco e guia de revogação — somente leitura, sem credencial.",
  )
  .version(TOOL_VERSION);

function fail(message: string): never {
  console.error(`consent-guard: ${message}`);
  process.exit(1);
}

function repoRoot(): string {
  // dist/cli.js -> ../../ ; src/cli.ts -> ../
  const here = dirname(fileURLToPath(import.meta.url));
  return resolve(here, "..");
}

program
  .command("init")
  .description("Cria um inventário de exemplo (consent-inventory.example.json) para preencher")
  .option("-o, --output <arquivo>", "arquivo de saída", "consent-inventory.example.json")
  .action(async (options: { output: string }) => {
    const source = join(repoRoot(), "examples", "inventory.example.json");
    const target = resolve(options.output);
    try {
      const text = await readFile(source, "utf-8");
      await mkdir(dirname(target), { recursive: true });
      // Criação atômica exclusiva ('wx'): o arquivo só é criado se ainda
      // não existir — sem verificar-antes-de-usar (TOCTOU, CodeQL
      // js/file-system-race #7). Se já existir, o SO recusa com EEXIST.
      await writeFile(target, text, { encoding: "utf-8", flag: "wx" });
      console.info(`Inventário de exemplo criado em ${target}`);
      console.info("Preencha com os seus apps (veja docs/inventory-format.md) e rode: consent-guard audit -i <arquivo>");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "EEXIST") {
        fail(`O arquivo "${target}" já existe. Apague-o ou escolha outro nome com --output.`);
      }
      fail("Não foi possível criar o inventário de exemplo.");
    }
  });

program
  .command("audit")
  .description("Audita o inventário e gera o relatório de risco (JSON + Markdown)")
  .requiredOption("-i, --input <arquivo>", "inventário de consentimentos (JSON)")
  .option("-o, --output <arquivo>", "relatório JSON de saída", "consent-report.json")
  .option("--md <arquivo>", "relatório Markdown de saída", "consent-report.md")
  .action(async (options: { input: string; output: string; md: string }) => {
    const inventory = await readInventoryFile(resolve(options.input)).catch((error: Error) => {
      fail(error.message);
    });
    const report = buildReport(inventory);
    const jsonPath = resolve(options.output);
    const mdPath = resolve(options.md);
    try {
      await mkdir(dirname(jsonPath), { recursive: true });
      await writeFile(jsonPath, `${JSON.stringify(report, null, 2)}\n`, "utf-8");
      await writeFile(mdPath, buildMarkdownReport(report), "utf-8");
    } catch {
      fail("Não foi possível escrever o relatório.");
    }
    const { summary } = report;
    console.info(`Auditados ${summary.total} apps — ${summary.forgotten} esquecidos, ${summary.criticalAndHigh} críticos/altos.`);
    console.info(`Relatório JSON: ${jsonPath}`);
    console.info(`Relatório Markdown: ${mdPath}`);
    console.info("Para ver o painel: consent-guard serve --report consent-report.json");
  });

program
  .command("serve")
  .description("Serve o painel web local com o relatório (somente 127.0.0.1)")
  .option("--report <arquivo>", "relatório JSON a exibir", join(repoRoot(), "examples", "report.example.json"))
  .option("-p, --port <porta>", "porta local", "4173")
  .action(async (options: { report: string; port: string }) => {
    const port = Number.parseInt(options.port, 10);
    if (!Number.isInteger(port) || port < 1024 || port > 65535) {
      fail("Porta inválida — use um número entre 1024 e 65535.");
    }
    const reportPath = resolve(options.report);
    if (!existsSync(reportPath)) {
      fail(`Relatório não encontrado em "${reportPath}". Gere um com: consent-guard audit -i <inventário>`);
    }
    const panelDir = join(repoRoot(), "dist", "panel");
    if (!existsSync(join(panelDir, "index.html"))) {
      fail("Painel não encontrado. Rode \"npm run build\" antes de servir.");
    }
    const { url, close } = await startPanelServer({ panelDir, reportPath, port }).catch(() => {
      fail(`Não foi possível subir o servidor na porta ${port} (já está em uso?).`);
    });
    console.info(`Painel do consent-guard em ${url}`);
    console.info("Somente local (127.0.0.1). Feche com Ctrl+C.");
    const shutdown = async () => {
      await close();
      process.exit(0);
    };
    process.on("SIGINT", () => void shutdown());
    process.on("SIGTERM", () => void shutdown());
  });

program
  .command("guide")
  .description("Mostra o passo a passo de revogação de um provedor")
  .argument("<provedor>", "google, microsoft ou github")
  .action((providerArg: string) => {
    const provider = providerArg.toLowerCase() as Provider;
    if (!PROVIDERS.includes(provider)) {
      fail(`Provedor desconhecido: "${providerArg}". Use google, microsoft ou github.`);
    }
    const guide = getGuide(provider);
    console.info(`${guide.title} — ${PROVIDER_LABELS[provider]}`);
    console.info(`Página oficial: ${guide.url}`);
    console.info("");
    guide.steps.forEach((step, index) => console.info(`${index + 1}. ${step}`));
    console.info("");
    console.info("Depois de revogar:");
    guide.after.forEach((item) => console.info(`- ${item}`));
  });

program
  .command("providers")
  .description("Lista os provedores suportados e os escopos catalogados")
  .action(() => {
    for (const provider of PROVIDERS) {
      console.info(`- ${PROVIDER_LABELS[provider]} (${provider}) — revogação: ${REVOCATION_GUIDES[provider].url}`);
    }
  });

program.parseAsync(process.argv).catch(() => {
  fail("Falha ao executar o comando.");
});
