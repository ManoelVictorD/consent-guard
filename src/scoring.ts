/**
 * Pontuação de risco — consent-guard.
 *
 * Fórmula documentada (ver docs/architecture.md):
 *   score = min(100, escopos + dormência + editor + esquecido-com-poder)
 *
 * - escopos: soma dos pesos do catálogo, com teto de 55;
 * - dormência: nunca usado +25 · sem uso há 365+ dias +30 · 180+ dias +20 · 90+ dias +10;
 * - editor: não verificado +10 · sem homepage +5;
 * - esquecido-com-poder: dormente (180+ dias ou nunca) E com escopo de
 *   escrita/acesso total +10.
 *
 * Faixas: 0–29 Baixo · 30–59 Médio · 60–79 Alto · 80–100 Crítico.
 * "Esquecido" = sem uso há 180+ dias ou sem registro de uso.
 *
 * A pontuação é uma heurística de priorização, não uma prova de
 * comprometimento — ver README.md ("Limites honestos").
 */
import { describeScope, type Provider } from "./catalog.js";
import type { ConsentApp } from "./inventory.js";

export const SCOPE_SCORE_CAP = 55;
export const MAX_SCORE = 100;
export const FORGOTTEN_DAYS = 180;

export type RiskBand = "Baixo" | "Médio" | "Alto" | "Crítico";

export interface ScoredScope {
  scope: string;
  label: string;
  weight: number;
  category: string;
  poderoso: boolean;
  conhecido: boolean;
}

export interface ScoredApp {
  id: string;
  name: string;
  provider: Provider;
  score: number;
  band: RiskBand;
  forgotten: boolean;
  daysSinceLastUse: number | null;
  grantedAt: string;
  lastUsed: string | null;
  verifiedPublisher: boolean;
  homepage?: string;
  scopes: ScoredScope[];
  reasons: string[];
}

export function riskBand(score: number): RiskBand {
  if (score >= 80) return "Crítico";
  if (score >= 60) return "Alto";
  if (score >= 30) return "Médio";
  return "Baixo";
}

export function daysBetween(fromIsoDate: string, toIsoDate: string): number {
  const from = new Date(`${fromIsoDate}T00:00:00Z`).getTime();
  const to = new Date(`${toIsoDate}T00:00:00Z`).getTime();
  return Math.max(0, Math.floor((to - from) / 86_400_000));
}

function dormancyPoints(daysSinceLastUse: number | null, reasons: string[]): number {
  if (daysSinceLastUse === null) {
    reasons.push("Sem registro de uso — o app pode estar esquecido (+25).");
    return 25;
  }
  if (daysSinceLastUse >= 365) {
    reasons.push(`Sem uso há ${daysSinceLastUse} dias (mais de 1 ano) (+30).`);
    return 30;
  }
  if (daysSinceLastUse >= 180) {
    reasons.push(`Sem uso há ${daysSinceLastUse} dias (mais de 6 meses) (+20).`);
    return 20;
  }
  if (daysSinceLastUse >= 90) {
    reasons.push(`Sem uso há ${daysSinceLastUse} dias (+10).`);
    return 10;
  }
  return 0;
}

export function scoreApp(app: ConsentApp, referenceDate: string): ScoredApp {
  const reasons: string[] = [];
  const scoredScopes: ScoredScope[] = app.scopes.map((scope) => {
    const info = describeScope(app.provider, scope);
    return {
      scope,
      label: info.label,
      weight: info.weight,
      category: info.category,
      poderoso: info.poderoso,
      conhecido: info.category !== "desconhecido",
    };
  });

  const rawScopeScore = scoredScopes.reduce((sum, item) => sum + item.weight, 0);
  const scopeScore = Math.min(SCOPE_SCORE_CAP, rawScopeScore);
  if (rawScopeScore > SCOPE_SCORE_CAP) {
    reasons.push(
      `Escopos somam ${rawScopeScore} pontos de risco (teto de ${SCOPE_SCORE_CAP} aplicado).`,
    );
  } else {
    reasons.push(`Escopos somam ${rawScopeScore} pontos de risco.`);
  }
  const unknownCount = scoredScopes.filter((item) => !item.conhecido).length;
  if (unknownCount > 0) {
    reasons.push(
      `${unknownCount} escopo(s) fora do catálogo, tratado(s) como sensível(is) por precaução.`,
    );
  }

  const daysSinceLastUse =
    app.lastUsed === null ? null : daysBetween(app.lastUsed, referenceDate);
  const dormant = daysSinceLastUse === null || daysSinceLastUse >= FORGOTTEN_DAYS;
  const dormancy = dormancyPoints(daysSinceLastUse, reasons);

  let publisherPoints = 0;
  if (!app.verifiedPublisher) {
    publisherPoints += 10;
    reasons.push("Editor não verificado pelo provedor (+10).");
  }
  if (app.homepage === undefined) {
    publisherPoints += 5;
    reasons.push("App sem página oficial informada (+5).");
  }

  const hasPower = scoredScopes.some((item) => item.poderoso);
  let forgottenPowerPoints = 0;
  if (dormant && hasPower) {
    forgottenPowerPoints = 10;
    reasons.push("Esquecido E com poder de escrita/acesso total (+10).");
  }

  const score = Math.min(
    MAX_SCORE,
    scopeScore + dormancy + publisherPoints + forgottenPowerPoints,
  );

  const scored: ScoredApp = {
    id: app.id,
    name: app.name,
    provider: app.provider,
    score,
    band: riskBand(score),
    forgotten: dormant,
    daysSinceLastUse,
    grantedAt: app.grantedAt,
    lastUsed: app.lastUsed,
    verifiedPublisher: app.verifiedPublisher,
    ...(app.homepage !== undefined ? { homepage: app.homepage } : {}),
    scopes: scoredScopes,
    reasons,
  };
  return scored;
}

export function scoreInventory(
  apps: ConsentApp[],
  referenceDate: string,
): ScoredApp[] {
  return apps
    .map((app) => scoreApp(app, referenceDate))
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, "pt-BR"));
}
