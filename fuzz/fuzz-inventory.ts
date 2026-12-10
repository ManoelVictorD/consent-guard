// A46 — fuzzing do parser de inventário (fast-check) (baseline v2.9).
//
// O alvo é `parseInventoryText` (src/inventory.ts): lê o arquivo JSON de
// inventário de consentimentos que o usuário monta (entrada não confiável
// — arquivo local). O contrato documentado é fail-closed: entrada inválida
// vira `InventoryError` — e NENHUMA outra exceção pode escapar. Um
// inventário com forma válida tem que ser aceito, com ids únicos e dentro
// dos limites (1–500 apps, 1–50 escopos por app).
import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { InventoryError, parseInventoryText } from '../src/inventory';

const RUNS = Number(process.env.FUZZ_RUNS ?? 1000);

const PROVIDERS = ['google', 'microsoft', 'github'] as const;

const appArb = (index: number) =>
  fc.record({
    id: fc.constant(`app-${index}`),
    name: fc.string({ minLength: 1, maxLength: 120 }),
    provider: fc.constantFrom(...PROVIDERS),
    scopes: fc.array(fc.string({ minLength: 1, maxLength: 200 }), {
      minLength: 1,
      maxLength: 50,
    }),
    grantedAt: fc
      .tuple(
        fc.integer({ min: 2020, max: 2026 }),
        fc.integer({ min: 1, max: 12 }),
        fc.integer({ min: 1, max: 28 }),
      )
      .map(
        ([y, m, d]) =>
          `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      ),
    lastUsed: fc.constant(null),
    verifiedPublisher: fc.boolean(),
  });

const inventoryArb = fc
  .array(fc.integer({ min: 0, max: 4 }), { minLength: 1, maxLength: 3 })
  .chain((slots) =>
    fc.record({
      version: fc.constant(1),
      apps: fc.tuple(...slots.map((_, i) => appArb(i))),
    }),
  );

function expectOnlyInventoryError(fn: () => unknown): unknown {
  try {
    return { ok: true, value: fn() };
  } catch (err) {
    expect(err).toBeInstanceOf(InventoryError);
    return { ok: false };
  }
}

describe('fuzz: parseInventoryText', () => {
  it('só falha com InventoryError em texto arbitrário', () => {
    fc.assert(
      fc.property(
        fc.oneof(fc.string({ maxLength: 5000 }), fc.jsonValue().map((v) => JSON.stringify(v))),
        (raw) => {
          const result = expectOnlyInventoryError(() => parseInventoryText(raw));
          if (result.ok) {
            const inv = result.value as { version: number; apps: unknown[] };
            expect(inv.version).toBe(1);
            expect(inv.apps.length).toBeGreaterThanOrEqual(1);
            expect(inv.apps.length).toBeLessThanOrEqual(500);
          }
        },
      ),
      { numRuns: RUNS },
    );
  });

  it('aceita inventários com forma válida', () => {
    fc.assert(
      fc.property(inventoryArb, (raw) => {
        const parsed = parseInventoryText(JSON.stringify(raw));
        expect(parsed.version).toBe(1);
        expect(parsed.apps).toHaveLength(raw.apps.length);
        const ids = parsed.apps.map((a) => a.id);
        expect(new Set(ids).size).toBe(ids.length);
      }),
      { numRuns: RUNS },
    );
  });
});
