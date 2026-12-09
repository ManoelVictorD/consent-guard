/**
 * Catálogo de escopos OAuth — consent-guard.
 *
 * Cada escopo conhecido tem: peso de risco, descrição em linguagem simples
 * (pt-BR) e categoria. Escopo desconhecido NÃO é ignorado: recebe peso
 * padrão e é sinalizado (fail-closed — ver THREAT-MODEL.md).
 *
 * Pesos (0–100 por app, somados com teto de 55 na pontuação de escopos):
 * - identidade básica ......... 5
 * - leitura de dado pessoal ... 15–30
 * - escrita / envio ........... 30–45
 * - acesso total .............. 50–55
 * - persistência (offline) .... 10
 *
 * Fontes dos escopos: documentação oficial de cada provedor
 * (Google OAuth 2.0 Scopes, Microsoft Graph permissions, GitHub OAuth scopes).
 */

export type ScopeCategory =
  | "identidade"
  | "leitura"
  | "escrita"
  | "total"
  | "persistencia"
  | "desconhecido";

export interface ScopeInfo {
  /** Peso de risco do escopo (5–55). */
  weight: number;
  /** O que o escopo permite, em linguagem simples (pt-BR). */
  label: string;
  category: ScopeCategory;
  /** true quando o escopo permite escrever, enviar ou apagar (poder de ação). */
  poderoso: boolean;
}

export type Provider = "google" | "microsoft" | "github";

export const PROVIDERS: Provider[] = ["google", "microsoft", "github"];

export const PROVIDER_LABELS: Record<Provider, string> = {
  google: "Google",
  microsoft: "Microsoft",
  github: "GitHub",
};

const google: Record<string, ScopeInfo> = {
  openid: { weight: 5, label: "Confirma quem você é (login)", category: "identidade", poderoso: false },
  email: { weight: 5, label: "Vê o seu endereço de e-mail", category: "identidade", poderoso: false },
  profile: { weight: 5, label: "Vê nome e foto do perfil", category: "identidade", poderoso: false },
  "userinfo.email": { weight: 5, label: "Vê o seu endereço de e-mail", category: "identidade", poderoso: false },
  "userinfo.profile": { weight: 5, label: "Vê nome e foto do perfil", category: "identidade", poderoso: false },
  "https://www.googleapis.com/auth/gmail.readonly": { weight: 30, label: "Lê os seus e-mails", category: "leitura", poderoso: false },
  "https://www.googleapis.com/auth/gmail.modify": { weight: 45, label: "Lê, envia e apaga e-mails por você", category: "escrita", poderoso: true },
  "https://www.googleapis.com/auth/gmail.send": { weight: 40, label: "Envia e-mails por você", category: "escrita", poderoso: true },
  "https://www.googleapis.com/auth/gmail.compose": { weight: 35, label: "Cria rascunhos e envia e-mails por você", category: "escrita", poderoso: true },
  "https://www.googleapis.com/auth/drive.readonly": { weight: 30, label: "Lê os arquivos do seu Drive", category: "leitura", poderoso: false },
  "https://www.googleapis.com/auth/drive.file": { weight: 25, label: "Acessa só os arquivos que você abriu com o app", category: "leitura", poderoso: false },
  "https://www.googleapis.com/auth/drive": { weight: 50, label: "Acesso TOTAL ao seu Drive (ler, criar e apagar tudo)", category: "total", poderoso: true },
  "https://www.googleapis.com/auth/drive.appdata": { weight: 15, label: "Lê os dados de configuração do app no Drive", category: "leitura", poderoso: false },
  "https://www.googleapis.com/auth/calendar.readonly": { weight: 20, label: "Lê a sua agenda", category: "leitura", poderoso: false },
  "https://www.googleapis.com/auth/calendar": { weight: 35, label: "Lê e altera a sua agenda", category: "escrita", poderoso: true },
  "https://www.googleapis.com/auth/calendar.events": { weight: 30, label: "Lê e cria eventos na sua agenda", category: "escrita", poderoso: true },
  "https://www.googleapis.com/auth/contacts.readonly": { weight: 20, label: "Lê os seus contatos", category: "leitura", poderoso: false },
  "https://www.googleapis.com/auth/contacts": { weight: 30, label: "Lê e altera os seus contatos", category: "escrita", poderoso: true },
  "https://www.googleapis.com/auth/youtube.readonly": { weight: 15, label: "Lê a sua conta do YouTube", category: "leitura", poderoso: false },
  "https://www.googleapis.com/auth/youtube": { weight: 30, label: "Gerencia o seu canal do YouTube", category: "escrita", poderoso: true },
};

const microsoft: Record<string, ScopeInfo> = {
  openid: { weight: 5, label: "Confirma quem você é (login)", category: "identidade", poderoso: false },
  profile: { weight: 5, label: "Vê nome e foto do perfil", category: "identidade", poderoso: false },
  email: { weight: 5, label: "Vê o seu endereço de e-mail", category: "identidade", poderoso: false },
  "User.Read": { weight: 5, label: "Lê o seu perfil básico", category: "identidade", poderoso: false },
  "User.ReadBasic.All": { weight: 10, label: "Lê o perfil básico de usuários da organização", category: "leitura", poderoso: false },
  "Mail.Read": { weight: 30, label: "Lê os seus e-mails", category: "leitura", poderoso: false },
  "Mail.ReadWrite": { weight: 40, label: "Lê, envia e apaga e-mails por você", category: "escrita", poderoso: true },
  "Mail.Send": { weight: 40, label: "Envia e-mails por você", category: "escrita", poderoso: true },
  "Files.Read.All": { weight: 30, label: "Lê todos os seus arquivos (OneDrive/SharePoint)", category: "leitura", poderoso: false },
  "Files.ReadWrite.All": { weight: 50, label: "Acesso TOTAL aos seus arquivos (ler, criar e apagar tudo)", category: "total", poderoso: true },
  "Calendars.Read": { weight: 20, label: "Lê a sua agenda", category: "leitura", poderoso: false },
  "Calendars.ReadWrite": { weight: 35, label: "Lê e altera a sua agenda", category: "escrita", poderoso: true },
  "Contacts.Read": { weight: 20, label: "Lê os seus contatos", category: "leitura", poderoso: false },
  "Contacts.ReadWrite": { weight: 30, label: "Lê e altera os seus contatos", category: "escrita", poderoso: true },
  offline_access: { weight: 10, label: "Mantém o acesso mesmo quando você não está usando (acesso duradouro)", category: "persistencia", poderoso: false },
  "Directory.Read.All": { weight: 40, label: "Lê o diretório da organização (usuários e grupos)", category: "leitura", poderoso: false },
  "Group.Read.All": { weight: 25, label: "Lê os grupos da organização", category: "leitura", poderoso: false },
};

const github: Record<string, ScopeInfo> = {
  "read:user": { weight: 5, label: "Lê o seu perfil público", category: "identidade", poderoso: false },
  "user:email": { weight: 10, label: "Lê o seu endereço de e-mail", category: "identidade", poderoso: false },
  user: { weight: 15, label: "Lê e altera o seu perfil", category: "escrita", poderoso: true },
  repo: { weight: 50, label: "Acesso TOTAL aos seus repositórios (ler, escrever e apagar)", category: "total", poderoso: true },
  public_repo: { weight: 25, label: "Acessa os seus repositórios públicos", category: "escrita", poderoso: true },
  "repo:status": { weight: 15, label: "Lê o status dos seus repositórios", category: "leitura", poderoso: false },
  gist: { weight: 25, label: "Lê e cria gists por você", category: "escrita", poderoso: true },
  workflow: { weight: 40, label: "Altera workflows de CI (pode executar código no seu repo)", category: "escrita", poderoso: true },
  "admin:org": { weight: 50, label: "Administra as suas organizações (membros e times)", category: "total", poderoso: true },
  "read:org": { weight: 15, label: "Lê as suas organizações e times", category: "leitura", poderoso: false },
  delete_repo: { weight: 55, label: "Pode APAGAR os seus repositórios", category: "total", poderoso: true },
  "admin:public_key": { weight: 30, label: "Gerencia as suas chaves SSH", category: "escrita", poderoso: true },
  "admin:repo_hook": { weight: 40, label: "Gerencia webhooks dos repositórios", category: "escrita", poderoso: true },
  notifications: { weight: 15, label: "Lê as suas notificações", category: "leitura", poderoso: false },
};

export const SCOPE_CATALOG: Record<Provider, Record<string, ScopeInfo>> = {
  google,
  microsoft,
  github,
};

/** Escopo fora do catálogo: tratado como sensível por precaução (fail-closed). */
export const UNKNOWN_SCOPE: ScopeInfo = {
  weight: 25,
  label: "Escopo não catalogado — tratado como sensível por precaução",
  category: "desconhecido",
  poderoso: false,
};

export function describeScope(provider: Provider, scope: string): ScopeInfo {
  return SCOPE_CATALOG[provider][scope] ?? UNKNOWN_SCOPE;
}
