/**
 * Testes antecipatórios (A109/F92, fechamento 17/12/2026):
 * - metamórfico: descrever o mesmo escopo é determinístico; escopo
 *   desconhecido nunca é tratado como seguro (risco mínimo declarado).
 * - combinatorial: todo provedor × escopo do catálogo tem categoria e
 *   explicação não vazias (nenhum buraco no catálogo).
 */
import { describe, expect, it } from "vitest";
import { describeScope, PROVIDERS, SCOPE_CATALOG, UNKNOWN_SCOPE } from "../src/catalog";

describe("antecipatórios", () => {
  it("combinatorial: catálogo completo sem buraco", () => {
    for (const p of PROVIDERS) {
      for (const [scope, info] of Object.entries(SCOPE_CATALOG[p])) {
        expect(info.category, `${p}:${scope}`).toBeTruthy();
        expect(info.label.length, `${p}:${scope}`).toBeGreaterThan(3);
      }
    }
  });
  it("metamórfico: descrição determinística e desconhecido não é seguro", () => {
    for (const p of PROVIDERS) {
      const a = describeScope(p, "escopo-que-nao-existe-xyz");
      expect(a).toEqual(UNKNOWN_SCOPE);
      expect(describeScope(p, "escopo-que-nao-existe-xyz")).toEqual(a);
    }
  });
});
