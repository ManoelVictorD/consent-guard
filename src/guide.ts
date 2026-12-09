/**
 * Guia de revogação passo a passo (pt-BR) — consent-guard.
 *
 * Os passos apontam para as telas oficiais de cada provedor. Nenhum passo
 * pede senha, token ou credencial — a revogação é feita pelo próprio usuário
 * na conta dele, e o consent-guard nunca toca na conta.
 */
import type { Provider } from "./catalog.js";

export interface RevocationGuide {
  provider: Provider;
  title: string;
  url: string;
  steps: string[];
  after: string[];
}

export const REVOCATION_GUIDES: Record<Provider, RevocationGuide> = {
  google: {
    provider: "google",
    title: "Revogar no Google",
    url: "https://myaccount.google.com/permissions",
    steps: [
      "Abra https://myaccount.google.com/permissions e faça login na conta Google que você quer auditar.",
      "Na lista “Acesso de terceiros”, encontre o app pelo nome.",
      "Clique no app para ver exatamente o que ele pode acessar.",
      "Clique em “Remover acesso” e confirme em “OK”.",
      "Repita para cada app da lista que você não reconhece ou não usa mais.",
    ],
    after: [
      "Se o app era malicioso ou você não o reconhece, troque a senha da conta e ative a verificação em duas etapas.",
      "Revise também os dispositivos conectados em https://myaccount.google.com/device-activity — um acesso roubado não some só com a troca de senha.",
    ],
  },
  microsoft: {
    provider: "microsoft",
    title: "Revogar na Microsoft",
    url: "https://account.microsoft.com/privacy/app-access",
    steps: [
      "Abra https://account.microsoft.com/privacy/app-access e faça login na conta Microsoft que você quer auditar.",
      "Na lista “Aplicativos e serviços”, encontre o app pelo nome.",
      "Clique em “Editar” ao lado do app para ver as permissões concedidas.",
      "Clique em “Remover estas permissões” e confirme.",
      "Repita para cada app da lista que você não reconhece ou não usa mais.",
    ],
    after: [
      "Se o app era malicioso ou você não o reconhece, troque a senha e ative a verificação em duas etapas.",
      "Revise os dispositivos em https://account.microsoft.com/devices — no phishing por device-code (Huntress, 03/12/2026), trocar a senha NÃO remove o acesso: é preciso excluir o dispositivo invasor.",
      "No trabalho, avise o time de segurança: o app pode ter sido autorizado em contas corporativas também.",
    ],
  },
  github: {
    provider: "github",
    title: "Revogar no GitHub",
    url: "https://github.com/settings/applications",
    steps: [
      "Abra https://github.com/settings/applications e faça login na conta GitHub que você quer auditar.",
      "Na aba “Authorized OAuth Apps”, encontre o app pelo nome.",
      "Clique no app para ver os escopos concedidos (ex.: repo, workflow, delete_repo).",
      "Clique em “Revoke” e confirme.",
      "Repita para cada app da lista que você não reconhece ou não usa mais. Revise também a aba “Authorized GitHub Apps”.",
    ],
    after: [
      "Se o app tinha o escopo “repo” ou “workflow”, revise os seus repositórios: commits, workflows e segredos recentes.",
      "Se você não reconhece o app, troque a senha, revise as chaves SSH e ative a autenticação em dois fatores.",
    ],
  },
};

export function getGuide(provider: Provider): RevocationGuide {
  return REVOCATION_GUIDES[provider];
}
