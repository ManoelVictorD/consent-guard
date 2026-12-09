/**
 * Relatório de auditoria — consent-guard.
 *
 * Gera o relatório JSON (consumido pelo painel) e a versão Markdown
 * (para leitura e arquivamento). O relatório contém apenas metadados de
 * consentimento — nenhum token, nenhuma credencial, nenhum dado pessoal
 * além dos nomes dos apps que o próprio usuário informou no inventário.
 */
import { PROVIDER_LABELS, type Provider } from "./catalog.js";
import { REVOCATION_GUIDES } from "./guide.js";
import type { Inventory } from "./inventory.js";
import { scoreInventory, type RiskBand, type ScoredApp } from "./scoring.js";

export const TOOL_VERSION = "1.0.0";

export interface ReportSummary {
  total: number;
  forgotten: number;
  byBand: Record<RiskBand, number>;
  byProvider: Record<Provider, number>;
  criticalAndHigh: number;
  withWritePower: number;
}

export interface ConsentReport {
  tool: "consent-guard";
  version: string;
  generatedAt: string;
  referenceDate: string;
  inventory: { apps: number; ownerLabel?: string; exportedAt?: string };
  summary: ReportSummary;
  apps: ScoredApp[];
  guides: Record<Provider, { title: string; url: string; steps: string[]; after: string[] }>;
}

export function todayIsoDate(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function buildReport(
  inventory: Inventory,
  now: Date = new Date(),
): ConsentReport {
  const referenceDate = todayIsoDate(now);
  const apps = scoreInventory(inventory.apps, referenceDate);

  const byBand: Record<RiskBand, number> = { Baixo: 0, Médio: 0, Alto: 0, Crítico: 0 };
  const byProvider: Record<Provider, number> = { google: 0, microsoft: 0, github: 0 };
  let forgotten = 0;
  let withWritePower = 0;
  for (const app of apps) {
    byBand[app.band] += 1;
    byProvider[app.provider] += 1;
    if (app.forgotten) forgotten += 1;
    if (app.scopes.some((scope) => scope.poderoso)) withWritePower += 1;
  }

  const guides = Object.fromEntries(
    (Object.keys(REVOCATION_GUIDES) as Provider[]).map((provider) => [
      provider,
      {
        title: REVOCATION_GUIDES[provider].title,
        url: REVOCATION_GUIDES[provider].url,
        steps: REVOCATION_GUIDES[provider].steps,
        after: REVOCATION_GUIDES[provider].after,
      },
    ]),
  ) as ConsentReport["guides"];

  return {
    tool: "consent-guard",
    version: TOOL_VERSION,
    generatedAt: now.toISOString(),
    referenceDate,
    inventory: {
      apps: inventory.apps.length,
      ownerLabel: inventory.ownerLabel,
      exportedAt: inventory.exportedAt,
    },
    summary: {
      total: apps.length,
      forgotten,
      byBand,
      byProvider,
      criticalAndHigh: byBand["Crítico"] + byBand["Alto"],
      withWritePower,
    },
    apps,
    guides,
  };
}

export function buildMarkdownReport(report: ConsentReport): string {
  const lines: string[] = [];
  const { summary } = report;
  lines.push("# Relatório consent-guard — auditoria de consentimentos OAuth");
  lines.push("");
  lines.push(`Gerado em ${report.generatedAt} (referência: ${report.referenceDate}).`);
  lines.push("");
  lines.push("## Resumo");
  lines.push("");
  lines.push(`- **Apps auditados:** ${summary.total}`);
  lines.push(`- **Esquecidos (sem uso há 6+ meses ou sem registro):** ${summary.forgotten}`);
  lines.push(`- **Críticos + altos:** ${summary.criticalAndHigh}`);
  lines.push(`- **Com poder de escrita/acesso total:** ${summary.withWritePower}`);
  lines.push(`- **Por faixa:** Baixo ${summary.byBand.Baixo} · Médio ${summary.byBand.Médio} · Alto ${summary.byBand.Alto} · Crítico ${summary.byBand.Crítico}`);
  lines.push(`- **Por provedor:** Google ${summary.byProvider.google} · Microsoft ${summary.byProvider.microsoft} · GitHub ${summary.byProvider.github}`);
  lines.push("");
  lines.push("## Apps por risco (do maior para o menor)");
  lines.push("");
  for (const app of report.apps) {
    const lastUsed = app.lastUsed ?? "sem registro";
    lines.push(`### ${app.score} — ${app.band} — ${app.name} (${PROVIDER_LABELS[app.provider]})`);
    lines.push("");
    lines.push(`- Último uso: ${lastUsed} · Concedido em: ${app.grantedAt}`);
    lines.push(`- Editor verificado: ${app.verifiedPublisher ? "sim" : "não"}`);
    lines.push(`- Por que essa pontuação: ${app.reasons.join(" ")}`);
    lines.push(`- Escopos: ${app.scopes.map((scope) => `${scope.scope} (${scope.label})`).join("; ")}`);
    lines.push(`- Para revogar: ${report.guides[app.provider].url}`);
    lines.push("");
  }
  lines.push("## Como revogar (passo a passo)");
  lines.push("");
  for (const provider of Object.keys(report.guides) as Provider[]) {
    const guide = report.guides[provider];
    lines.push(`### ${guide.title} — ${guide.url}`);
    lines.push("");
    guide.steps.forEach((step, index) => lines.push(`${index + 1}. ${step}`));
    lines.push("");
    lines.push("Depois de revogar:");
    lines.push("");
    guide.after.forEach((item) => lines.push(`- ${item}`));
    lines.push("");
  }
  lines.push("## Limites honestos");
  lines.push("");
  lines.push(
    "A pontuação é uma heurística de priorização a partir dos escopos declarados, do tempo sem uso e da verificação do editor. Ela não prova que um app foi comprometido — e um app com pontuação baixa ainda pode ser malicioso. Revogue tudo o que você não reconhece ou não usa, mesmo com pontuação baixa.",
  );
  lines.push("");
  return lines.join("\n");
}
