import { describe, expect, it } from "vitest";
import { somarDias, type Registro } from "../src/motor/ciclos.ts";
import { cicloMedio, deslocamentos, rotuloDia } from "../src/motor/ciclomedio.ts";

/** n ciclos de 28 dias; irritabilidade 3 nos 5 dias antes da menstruação e 0 no resto. */
function diario(n: number, duracao = 28): Registro[] {
  const r: Registro[] = [];
  for (let c = 0; c < n; c++) {
    const inicio = somarDias("2026-01-01", c * duracao);
    for (let d = 0; d < duracao; d++) {
      r.push({ data: somarDias(inicio, d), fluxo: d < 4 ? 3 : 0, sintomas: { irritabilidade: d >= duracao - 5 ? 3 : 0 } });
    }
  }
  r.push({ data: somarDias("2026-01-01", n * duracao), fluxo: 3, sintomas: {} });
  return r;
}

describe("ciclo médio", () => {
  it("põe a piora sempre nas mesmas colunas antes do 1º dia", () => {
    const l = cicloMedio(diario(4), "irritabilidade");
    const por = Object.fromEntries(deslocamentos().map((d, i) => [d, l.medias[i]]));
    expect(por[-5]).toBe(3);
    expect(por[-1]).toBe(3);
    expect(por[-6]).toBe(0);
    expect(por[0]).toBe(0);
    expect(por[7]).toBe(0);
  });

  it("alinha ciclos de tamanhos diferentes pelo início", () => {
    const a = diario(2, 26);
    const b = diario(2, 32).map((x) => ({ ...x, data: somarDias(x.data, 26 * 2 + 1 + 40) }));
    const l = cicloMedio([...a, ...b], "irritabilidade");
    expect(l.medias[deslocamentos().indexOf(-3)]).toBe(3);
  });

  it("sem 2 ciclos naquele dia, não inventa média", () => {
    // 1 ciclo completo: a semana antes só existe uma vez
    const l = cicloMedio(diario(1), "irritabilidade");
    expect(l.medias.slice(0, 7).every((m) => m === null)).toBe(true);
  });

  it("rótulos", () => {
    expect([rotuloDia(-2), rotuloDia(0), rotuloDia(3)]).toEqual(["-2", "1º dia", "+3"]);
  });
});
