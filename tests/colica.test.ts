import { expect, it } from "vitest";
import { somarDias, type Registro } from "../src/motor/ciclos.ts";
import { colicaResistente, fraseColica } from "../src/motor/colica.ts";

/** n ciclos de 28 dias; nos 2 primeiros dias, cólica `dor` com `comp` comprimidos. */
function diario(n: number, dor: number, comp: number): Registro[] {
  const r: Registro[] = [];
  for (let c = 0; c < n; c++) {
    const inicio = somarDias("2026-01-01", c * 28);
    for (let d = 0; d < 28; d++) {
      r.push({ data: somarDias(inicio, d), fluxo: d < 4 ? 3 : 0, sintomas: d < 2 ? { colica: dor } : {}, ...(d < 2 && comp ? { analgesicos: comp } : {}) });
    }
  }
  r.push({ data: somarDias("2026-01-01", n * 28), fluxo: 3, sintomas: {} });
  return r;
}

it("cólica forte mesmo com remédio em 2+ ciclos vale conversar", () => {
  const c = colicaResistente(diario(3, 3, 2));
  expect(c).toEqual({ ciclos: 3, ciclosComDor: 3, dias: 6 });
  expect(fraseColica(c)).toContain("ESHRE, 2022");
});

it("se o remédio resolve (cólica leve) ou não tomou, não acusa", () => {
  expect(fraseColica(colicaResistente(diario(3, 1, 2)))).toBeNull();
  expect(fraseColica(colicaResistente(diario(3, 3, 0)))).toBeNull();
  expect(colicaResistente([])).toBeNull();
});

it("um ciclo só não basta", () => {
  expect(fraseColica(colicaResistente(diario(1, 3, 2)))).toBeNull();
});
