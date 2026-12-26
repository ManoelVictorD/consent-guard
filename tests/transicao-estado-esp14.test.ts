import { describe, expect, it } from "vitest";
import { riskBand } from "../src/scoring.js";

// ESP-14 (ISTQB 4.2.4), 2026-12-26: a faixa de risco é o estado que a
// pessoa vê para decidir revogar. Estados: Baixo, Médio, Alto,
// Crítico. Evento: a pontuação do app sobe ou desce quando escopo,
// dormência ou editor mudam. Transições válidas: Baixo para Médio em
// 30, Médio para Alto em 60, Alto para Crítico em 80, e o caminho de
// volta ao revogar escopo. Cobertura: 3 de 3 subidas de faixa nos
// limiares exatos, 3 descidas logo abaixo dos limiares e a transição
// inválida de pular faixa com um ponto só, que não acontece.
describe("transição de faixa de risco (ESP-14)", () => {
  it("sobe de faixa exatamente nos limiares 30, 60 e 80", () => {
    expect(riskBand(29)).toBe("Baixo");
    expect(riskBand(30)).toBe("Médio");
    expect(riskBand(59)).toBe("Médio");
    expect(riskBand(60)).toBe("Alto");
    expect(riskBand(79)).toBe("Alto");
    expect(riskBand(80)).toBe("Crítico");
  });

  it("desce de faixa quando a pontuação cai abaixo do limiar", () => {
    expect(riskBand(100)).toBe("Crítico");
    expect(riskBand(79)).toBe("Alto");
    expect(riskBand(59)).toBe("Médio");
    expect(riskBand(29)).toBe("Baixo");
    expect(riskBand(0)).toBe("Baixo");
  });

  it("um ponto nunca pula uma faixa inteira", () => {
    const ordem = ["Baixo", "Médio", "Alto", "Crítico"];
    for (let score = 0; score < 100; score += 1) {
      const salto =
        ordem.indexOf(riskBand(score + 1)) - ordem.indexOf(riskBand(score));
      expect(salto).toBeLessThanOrEqual(1);
    }
  });
});
