# Formato do inventário — consent-guard

O consent-guard **não se conecta** à sua conta. Você monta o inventário
(JSON) a partir das telas oficiais de cada provedor e o CLI pontua o risco.

## De onde tirar a lista

| Provedor | Tela oficial | O que anotar |
|---|---|---|
| Google | https://myaccount.google.com/permissions | Nome do app, o que ele pode acessar (escopos) e a data aproximada do último uso |
| Microsoft | https://account.microsoft.com/privacy/app-access | Nome do app, permissões listadas em "Editar" e último uso |
| GitHub | https://github.com/settings/applications | Nome do app, escopos em "Authorized OAuth Apps" e último uso |

Se a tela não mostrar a data do último uso, use `lastUsed: null` — o app
é tratado como "sem registro de uso" e soma risco por precaução.

## Formato

```json
{
  "version": 1,
  "ownerLabel": "Conta pessoal",
  "exportedAt": "2026-12-09",
  "apps": [
    {
      "id": "backup-fotos-2023",
      "name": "Backup Fotos 2023",
      "provider": "google",
      "scopes": ["https://www.googleapis.com/auth/drive"],
      "grantedAt": "2023-08-02",
      "lastUsed": "2025-06-10",
      "verifiedPublisher": false
    }
  ]
}
```

## Campos

| Campo | Obrigatório | Regra |
|---|---|---|
| `version` | sim | Sempre `1`. |
| `ownerLabel` | não | Rótulo livre (ex.: "Conta pessoal"). Máx. 120 caracteres. |
| `exportedAt` | não | Data `AAAA-MM-DD` em que a lista foi montada. |
| `apps` | sim | 1–500 apps. |
| `apps[].id` | sim | Único no inventário. Minúsculas, números, `-` e `_`. Máx. 128 caracteres. |
| `apps[].name` | sim | Nome do app como aparece na tela do provedor. Máx. 120 caracteres. |
| `apps[].provider` | sim | `google`, `microsoft` ou `github`. |
| `apps[].scopes` | sim | 1–50 escopos. Use a string exata do escopo (ex.: `https://www.googleapis.com/auth/drive`, `Mail.Read`, `repo`). Escopo fora do catálogo é tratado como sensível por precaução. |
| `apps[].grantedAt` | sim | Data `AAAA-MM-DD` em que o acesso foi concedido (aproximada, se necessário). |
| `apps[].lastUsed` | sim | Data `AAAA-MM-DD` do último uso, ou `null` quando não há registro. Nunca anterior a `grantedAt`. |
| `apps[].verifiedPublisher` | sim | `true` se o provedor marca o editor como verificado; `false` caso contrário. |
| `apps[].homepage` | não | URL `https` da página oficial do app, quando houver. |

## Escopos catalogados

Ver `src/catalog.ts` — a lista completa por provedor, com o peso de risco e
a descrição em linguagem simples de cada escopo.

## Limites

- Arquivo de no máximo 1 MB.
- Campos fora da lista acima são rejeitados (schema estrito) — um campo
  digitado errado falha com mensagem clara, em vez de ser ignorado em
  silêncio.
- O inventário fica na sua máquina: o CLI nunca envia o arquivo para lugar
  nenhum, e o relatório gerado contém só os nomes dos apps que você informou.
