/**
 * Inventário de consentimentos — schema de validação (Zod) e leitura de arquivo.
 *
 * O CLI nunca fala com Google/Microsoft/GitHub: ele lê um inventário local
 * (JSON) que o usuário monta a partir das telas oficiais de cada provedor
 * (ver docs/inventory-format.md). Somente leitura, nenhuma credencial.
 *
 * Regras de validação (fail-closed, A9/A10):
 * - arquivo de no máximo 1 MB; JSON válido; schema estrito (sem campo extra);
 * - 1–500 apps; ids únicos; escopos 1–50 por app;
 * - datas ISO válidas; lastUsed nunca anterior a grantedAt;
 * - homepage, quando presente, tem que ser URL https.
 */
import { readFile } from "node:fs/promises";
import { z } from "zod";
import { PROVIDERS, type Provider } from "./catalog.js";

export const MAX_INVENTORY_BYTES = 1_048_576; // 1 MB
export const MAX_APPS = 500;
export const MAX_SCOPES_PER_APP = 50;

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "data deve estar no formato AAAA-MM-DD")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
  }, "data inválida");

export const consentAppSchema = z
  .object({
    id: z
      .string()
      .min(1, "id é obrigatório")
      .max(128, "id com mais de 128 caracteres")
      .regex(/^[a-z0-9][a-z0-9_-]*$/, "id só aceita letras minúsculas, números, - e _"),
    name: z.string().min(1, "name é obrigatório").max(120, "name com mais de 120 caracteres"),
    provider: z.enum(PROVIDERS),
    scopes: z
      .array(z.string().min(1).max(200, "escopo com mais de 200 caracteres"))
      .min(1, "ao menos 1 escopo é obrigatório")
      .max(MAX_SCOPES_PER_APP, `no máximo ${MAX_SCOPES_PER_APP} escopos por app`),
    grantedAt: isoDate,
    lastUsed: isoDate.nullable(),
    verifiedPublisher: z.boolean(),
    homepage: z.string().url("homepage deve ser uma URL válida").startsWith("https://", "homepage deve usar https").optional(),
  })
  .strict()
  .refine(
    (app) => app.lastUsed === null || app.lastUsed >= app.grantedAt,
    "lastUsed não pode ser anterior a grantedAt",
  );

export const inventorySchema = z
  .object({
    version: z.literal(1),
    ownerLabel: z.string().min(1).max(120).optional(),
    exportedAt: isoDate.optional(),
    apps: z
      .array(consentAppSchema)
      .min(1, "o inventário precisa de ao menos 1 app")
      .max(MAX_APPS, `no máximo ${MAX_APPS} apps por inventário`),
  })
  .strict()
  .refine(
    (inventory) => new Set(inventory.apps.map((app) => app.id)).size === inventory.apps.length,
    "ids de app duplicados no inventário",
  );

export type ConsentApp = z.infer<typeof consentAppSchema>;
export type Inventory = z.infer<typeof inventorySchema>;
export type { Provider };

export class InventoryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InventoryError";
  }
}

function formatIssues(error: z.ZodError): string {
  const issues = error.issues.slice(0, 10).map((issue) => {
    const path = issue.path.length > 0 ? issue.path.join(".") : "inventário";
    return `${path}: ${issue.message}`;
  });
  const extra = error.issues.length > 10 ? ` (e mais ${error.issues.length - 10} problema(s))` : "";
  return `Inventário inválido:\n- ${issues.join("\n- ")}${extra}`;
}

export function parseInventoryText(text: string): Inventory {
  if (text.length > MAX_INVENTORY_BYTES) {
    throw new InventoryError(
      `Arquivo de inventário maior que o limite de 1 MB (${text.length} bytes).`,
    );
  }
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new InventoryError("Arquivo de inventário não é um JSON válido.");
  }
  const parsed = inventorySchema.safeParse(data);
  if (!parsed.success) {
    throw new InventoryError(formatIssues(parsed.error));
  }
  return parsed.data;
}

export async function readInventoryFile(path: string): Promise<Inventory> {
  let text: string;
  try {
    text = await readFile(path, "utf-8");
  } catch {
    throw new InventoryError(
      `Não foi possível ler o inventário em "${path}". Verifique se o arquivo existe e pode ser lido.`,
    );
  }
  return parseInventoryText(text);
}
