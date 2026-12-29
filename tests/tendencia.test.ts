import { expect, it } from "vitest";
import { somarDias, type Registro } from "../src/motor/ciclos.ts";
import { fraseTendencia, tendencia } from "../src/motor/tendencia.ts";

/** Ciclos de 28 dias; na semana antes de cada menstruação, irritabilidade com a nota da lista. */
function diario(notas: number[]): Registro[] {
  const r: Registro[] = [];
  notas.forEach((n, c) => {
    const inicio = somarDias("2026-01-01", c * 28);
    for (let d = 0; d < 28; d++) r.push({ data: somarDias(inicio, d), fluxo: d < 4 ? 3 : 0, sintomas: d >= 21 ? { irritabilidade: n } : {} });
  });
  r.push({ data: somarDias("2026-01-01", notas.length * 28), fluxo: 3, sintomas: {} });
  return r;
}

it("3 últimos ciclos piores que os 3 anteriores", () => {
  const t = tendencia(diario([1, 1, 1, 2, 3, 3]));
  expect(t).toEqual({ antes: 1, agora: 2.7, direcao: "piorando" });
  expect(fraseTendencia(t)).toContain("estão piorando");
  expect(fraseTendencia(t)).toContain("2,7");
});

it("melhorando e estável", () => {
  expect(tendencia(diario([3, 3, 2, 1, 1, 1]))?.direcao).toBe("melhorando");
  expect(tendencia(diario([2, 2, 2, 2, 2, 2]))?.direcao).toBe("estavel");
});

it("precisa de 6 ciclos com a semana anotada", () => {
  expect(tendencia(diario([1, 1, 1, 3, 3]))).toBeNull();
  expect(fraseTendencia(null)).toBeNull();
});
