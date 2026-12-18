/**
 * ConsentGuard — painel web (módulo ES, sem dependência externa).
 *
 * Proteção contra framing (o host local serve CSP por header; o frame-buster
 * é a compensação registrada no THREAT-MODEL.md). Todo valor vindo do
 * relatório passa por escapeHtml antes de entrar no HTML — o nome de um
 * app nunca pode virar código (ver tests/adversarial.test.ts).
 */
if (typeof window !== "undefined" && window.top !== window.self) {
  try {
    window.top.location = window.self.location;
  } catch {
    document.documentElement.style.display = "none";
  }
}


// Elevação ESP-04/12 (2026-12-18): zero innerHTML — o HTML já escapado
// (escapeHtml em todo dado) é parseado e importado como nós DOM.
export function definirHtml(elemento, html) {
  const doc = new DOMParser().parseFromString(html, "text/html");
  elemento.replaceChildren(...[...doc.body.childNodes].map((n) => document.importNode(n, true)));
}

const BANDAS = ["Baixo", "Médio", "Alto", "Crítico"];
const COR_FAIXA = {
  Baixo: "#15803d",
  Médio: "#a16207",
  Alto: "#c2410c",
  Crítico: "#9f1239",
};
const CLASSE_FAIXA = {
  Baixo: "baixo",
  Médio: "medio",
  Alto: "alto",
  Crítico: "critico",
};
const ROTULO_PROVEDOR = { google: "Google", microsoft: "Microsoft", github: "GitHub" };

export function escapeHtml(value) {
  return String(value).replace(/[&<>"'=]/g, (char) => {
    const mapa = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;", "=": "&#61;" };
    return mapa[char];
  });
}

function esc(value) {
  return escapeHtml(value ?? "");
}

// Só https vira href: um relatório adulterado com guia "javascript:..."
// não pode virar código ao clique (defesa em profundidade além do CSP).
export function urlSegura(value) {
  const texto = String(value ?? "").trim();
  return /^https:\/\//i.test(texto) ? texto : "";
}

function ultimoUso(app) {
  if (app.lastUsed === null || app.lastUsed === undefined) return "sem registro de uso";
  if (app.daysSinceLastUse === 0) return "hoje";
  if (app.daysSinceLastUse === 1) return "ontem";
  return `há ${app.daysSinceLastUse} dias`;
}

export function scoreRing(app) {
  const cor = COR_FAIXA[app.band] ?? "#831843";
  const raio = 26;
  const circ = 2 * Math.PI * raio;
  const preenchido = (Math.max(0, Math.min(100, app.score)) / 100) * circ;
  return (
    `<svg class="anel" width="64" height="64" viewBox="0 0 64 64" role="img" aria-label="Pontuação de risco ${esc(app.score)} de 100">` +
    `<circle cx="32" cy="32" r="${raio}" fill="none" stroke="#fbcfe8" stroke-width="7" />` +
    `<circle cx="32" cy="32" r="${raio}" fill="none" stroke="${cor}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${preenchido.toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 32 32)" />` +
    `<text x="32" y="36" text-anchor="middle" class="valor">${esc(app.score)}</text>` +
    `</svg>`
  );
}

export function renderAppCard(app) {
  const classe = CLASSE_FAIXA[app.band] ?? "medio";
  const esquecido = app.forgotten
    ? `<span class="chip esquecido">Esquecido</span>`
    : "";
  const motivo = app.reasons && app.reasons.length > 0 ? app.reasons[0] : "";
  const guia = urlSegura(app._guiaUrl);
  return (
    `<article class="app-card ${classe}" data-id="${esc(app.id)}">` +
    `<div class="app-topo">${scoreRing(app)}<div>` +
    `<h3 class="app-nome">${esc(app.name)}</h3>` +
    `<p class="app-meta">${esc(ROTULO_PROVEDOR[app.provider] || app.provider)} · ` +
    `último uso: ${esc(ultimoUso(app))} · concedido em ${esc(app.grantedAt)}</p>` +
    `<p class="app-meta"><span class="chip faixa-${classe}">${esc(app.band)}</span>${esquecido} ` +
    `<span class="chip">${esc(app.scopes.length)} escopo(s)</span></p>` +
    `</div></div>` +
    `<p class="app-motivo">${esc(motivo)}</p>` +
    `<div class="app-acoes">` +
    `<button type="button" class="btn-detalhe" data-detalhe="${esc(app.id)}">Ver detalhes e guia</button>` +
    (guia
      ? `<a class="btn-revogar" href="${esc(guia)}" target="_blank" rel="noopener noreferrer">Revogar no provedor</a>`
      : "") +
    `</div></article>`
  );
}

export function renderKpis(summary) {
  const cards = [
    {
      numero: summary.total,
      rotulo: "apps autorizados",
      detalhe: `${summary.byProvider.google} Google · ${summary.byProvider.microsoft} Microsoft · ${summary.byProvider.github} GitHub`,
    },
    {
      numero: summary.forgotten,
      rotulo: "esquecidos (6+ meses sem uso)",
      detalhe: "Revogar é 1 clique — comece por estes.",
      alerta: summary.forgotten > 0,
    },
    {
      numero: summary.criticalAndHigh,
      rotulo: "críticos + altos",
      detalhe: `${summary.byBand["Crítico"]} críticos · ${summary.byBand["Alto"]} altos`,
      alerta: summary.criticalAndHigh > 0,
    },
    {
      numero: summary.withWritePower,
      rotulo: "com poder de escrita ou acesso total",
      detalhe: "Podem enviar e-mail, alterar arquivos ou apagar repositórios.",
      alerta: summary.withWritePower > 0,
    },
  ];
  return cards
    .map(
      (card) =>
        `<div class="kpi"><div class="numero${card.alerta ? " alerta-numero" : ""}">${esc(card.numero)}</div>` +
        `<p class="rotulo">${esc(card.rotulo)}</p><p class="detalhe-kpi">${esc(card.detalhe)}</p></div>`,
    )
    .join("");
}

export function renderDistribuicao(summary) {
  const total = summary.total || 1;
  const segmentos = BANDAS.map((banda) => {
    const qtd = summary.byBand[banda] || 0;
    const pct = ((qtd / total) * 100).toFixed(1);
    // Sem style="" inline (CSP style-src 'self' bloqueia e suja o console,
    // regra 24/A39): a largura vai em data-pct e é aplicada via CSSOM em init().
    return `<span class="seg-${CLASSE_FAIXA[banda]}" data-pct="${pct}"></span>`;
  }).join("");
  const legenda = BANDAS.map(
    (banda) =>
      `<span><span class="ponto" data-cor="${COR_FAIXA[banda]}"></span>${esc(banda)}: ${esc(summary.byBand[banda] || 0)}</span>`,
  ).join("");
  return { segmentos, legenda };
}

// Aplica os valores de data-pct/data-cor via CSSOM (não é bloqueado pelo
// CSP style-src 'self', ao contrário do atributo style="..." inline).
export function aplicarEstilosDistribuicao() {
  document.querySelectorAll("#barra-distribuicao [data-pct]").forEach((el) => {
    el.style.width = `${el.getAttribute("data-pct")}%`;
  });
  document.querySelectorAll("#legenda-distribuicao [data-cor]").forEach((el) => {
    el.style.background = el.getAttribute("data-cor");
  });
}

export function renderDetalhe(app, guia) {
  const escopos = app.scopes
    .map(
      (item) =>
        `<div class="escopo"><span><code>${esc(item.scope)}</code><br />${esc(item.label)}</span>` +
        `<span class="peso">+${esc(item.weight)}</span></div>`,
    )
    .join("");
  const motivos = app.reasons.map((item) => `<li>${esc(item)}</li>`).join("");
  const passos = guia.steps.map((item) => `<li>${esc(item)}</li>`).join("");
  const depois = guia.after.map((item) => `<li>${esc(item)}</li>`).join("");
  return (
    `<h2>${esc(app.name)} — ${esc(app.score)} (${esc(app.band)})</h2>` +
    `<p>${esc(ROTULO_PROVEDOR[app.provider] || app.provider)} · último uso: ${esc(ultimoUso(app))} · ` +
    `concedido em ${esc(app.grantedAt)} · editor verificado: ${esc(app.verifiedPublisher ? "sim" : "não")}</p>` +
    `<h3>Por que essa pontuação</h3><ul>${motivos}</ul>` +
    `<h3>O que este app pode fazer (${esc(app.scopes.length)} escopo(s))</h3>${escopos}` +
    `<h3>${esc(guia.title)} — passo a passo</h3><ol>${passos}</ol>` +
    `<p><a class="btn-revogar" href="${esc(urlSegura(guia.url))}" target="_blank" rel="noopener noreferrer">Abrir a página oficial de revogação</a></p>` +
    `<h3>Depois de revogar</h3><ul>${depois}</ul>`
  );
}

function ordenarApps(apps, criterio) {
  const copia = [...apps];
  if (criterio === "score-asc") return copia.sort((a, b) => a.score - b.score);
  if (criterio === "nome") return copia.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  if (criterio === "uso") {
    return copia.sort((a, b) => (b.daysSinceLastUse ?? 99999) - (a.daysSinceLastUse ?? 99999));
  }
  return copia.sort((a, b) => b.score - a.score);
}

function aplicarFiltros(report, estado) {
  const busca = estado.busca.trim().toLowerCase();
  return report.apps.filter((app) => {
    if (busca && !app.name.toLowerCase().includes(busca)) return false;
    if (estado.provedor && app.provider !== estado.provedor) return false;
    if (estado.faixa && app.band !== estado.faixa) return false;
    if (estado.esquecidos && !app.forgotten) return false;
    return true;
  });
}

async function init() {
  const carregando = document.getElementById("estado-carregando");
  document.getElementById("alerta-tentar")?.addEventListener("click", () => window.location.reload());
  const alerta = document.getElementById("alerta");
  const alertaTexto = document.getElementById("alerta-texto");
  let report;
  try {
    const resposta = await fetch("/api/report", { headers: { accept: "application/json" } });
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
    report = await resposta.json();
  } catch {
    if (carregando) carregando.hidden = true;
    alerta.hidden = false;
    alertaTexto.textContent =
      "Não foi possível carregar o relatório. Rode `consent-guard audit -i <inventário>` e sirva o painel novamente.";
    return;
  }

  if (!report || !Array.isArray(report.apps) || !report.summary) {
    alerta.hidden = false;
    alertaTexto.textContent = "O relatório carregado está incompleto ou inválido.";
    return;
  }

  for (const app of report.apps) {
    const guia = report.guides && report.guides[app.provider];
    app._guiaUrl = guia ? guia.url : "";
  }

  if (carregando) carregando.hidden = true;
  definirHtml(document.getElementById("kpis"), renderKpis(report.summary));
  const dist = renderDistribuicao(report.summary);
  definirHtml(document.getElementById("barra-distribuicao"), dist.segmentos);
  definirHtml(document.getElementById("legenda-distribuicao"), dist.legenda);
  aplicarEstilosDistribuicao();

  const estado = { busca: "", provedor: "", faixa: "", esquecidos: false, ordenar: "score-desc" };
  const appsEl = document.getElementById("apps");
  const contagemEl = document.getElementById("contagem");
  const dialogo = document.getElementById("detalhe");
  const detalheConteudo = document.getElementById("detalhe-conteudo");

  function renderizar() {
    const filtrados = ordenarApps(aplicarFiltros(report, estado), estado.ordenar);
    contagemEl.textContent = `Exibindo ${filtrados.length} de ${report.apps.length} apps.`;
    if (filtrados.length === 0) {
      definirHtml(appsEl, `<p class="vazio">Nenhum app corresponde aos filtros. Limpe a busca ou amplie a faixa de risco.</p>`);
      return;
    }
    definirHtml(appsEl, filtrados.map((app) => renderAppCard(app)).join(""));
  }

  document.getElementById("filtro-busca").addEventListener("input", (evento) => {
    estado.busca = evento.target.value;
    renderizar();
  });
  document.getElementById("filtro-provedor").addEventListener("change", (evento) => {
    estado.provedor = evento.target.value;
    renderizar();
  });
  document.getElementById("filtro-faixa").addEventListener("change", (evento) => {
    estado.faixa = evento.target.value;
    renderizar();
  });
  document.getElementById("filtro-esquecidos").addEventListener("change", (evento) => {
    estado.esquecidos = evento.target.checked;
    renderizar();
  });
  document.getElementById("ordenar").addEventListener("change", (evento) => {
    estado.ordenar = evento.target.value;
    renderizar();
  });

  appsEl.addEventListener("click", (evento) => {
    const botao = evento.target.closest("[data-detalhe]");
    if (!botao) return;
    const app = report.apps.find((item) => item.id === botao.getAttribute("data-detalhe"));
    const guia = app ? report.guides[app.provider] : null;
    if (!app || !guia) return;
    definirHtml(detalheConteudo, renderDetalhe(app, guia));
    if (typeof dialogo.showModal === "function") dialogo.showModal();
  });

  renderizar();
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", () => {
    init().catch(() => {
      const alerta = document.getElementById("alerta");
      const alertaTexto = document.getElementById("alerta-texto");
      if (alerta && alertaTexto) {
        alerta.hidden = false;
        alertaTexto.textContent = "Não foi possível carregar o relatório.";
      }
    });
  });
}
