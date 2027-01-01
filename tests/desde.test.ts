import { expect, it } from "vitest";
import { somarDias, type Registro } from "../src/motor/ciclos.ts";
import { frasePersistentes, mesAno, sintomasPersistentes } from "../src/motor/desde.ts";

/** n ciclos de 28 dias desde 01/01/2026; `sint(c)` diz as notas do dia 1 do ciclo c. */
function diario(n: number, sint: (c: number) => Record<string, number>, diasUltimo = 28): Registro[] {
  const r: Registro[] = [];
  for (let c = 0; c < n; c++) {
    const inicio = somarDias("2026-01-01", c * 28);
    for (let d = 0; d < (c === n - 1 ? diasUltimo : 28); d++)
      r.push({ data: somarDias(inicio, d), fluxo: d < 4 ? 3 : 0, sintomas: d === 1 ? sint(c) : {} });
  }
  return r;
}

it("conta ciclos seguidos até o mais recente e diz desde quando", () => {
  const p = sintomasPersistentes(diario(6, (c) => (c >= 2 ? { colica: 3 } : { colica: 1 })));
  expect(p).toEqual([{ id: "colica", nome: "Cólica menstrual", ciclos: 4, desde: "2026-02-26" }]);
  expect(frasePersistentes(p)).toContain("cólica menstrual em 4 ciclos seguidos, desde fevereiro de 2026");
});

it("ciclo em andamento sem o sintoma ainda não zera a conta", () => {
  // ciclo atual com 1 dia só (o sintoma cai no dia 2): conta os 4 anteriores
  expect(sintomasPersistentes(diario(5, () => ({ colica: 2 }), 1))[0].ciclos).toBe(4);
});

it("falha no meio quebra a sequência; menos de 3 não aparece", () => {
  expect(sintomasPersistentes(diario(6, (c): Record<string, number> => (c === 3 ? {} : { colica: 2 })))).toEqual([]);
  expect(sintomasPersistentes(diario(2, () => ({ colica: 3 })))).toEqual([]);
  expect(frasePersistentes([])).toBeNull();
  expect(mesAno("2026-12-05")).toBe("dezembro de 2026");
});

it("entra no texto para a consulta", async () => {
  const { resumoTexto } = await import("../src/motor/relatorio.ts");
  const { avaliar } = await import("../src/motor/avaliar.ts");
  const regs = diario(4, () => ({ colica: 3 }));
  expect(resumoTexto(avaliar(regs, { idade: 30 }), { idade: 30 }, regs)).toContain("Há quanto tempo: Moderado ou forte");
});
