import { expect, it } from "vitest";
import { encontrarCiclos, fraseAnalgesicos, resumoAnalgesicos, somarDias, type Registro } from "../src/motor/ciclos.ts";
import { diarioEmCsv } from "../src/motor/planilha.ts";

/** Ciclos de 28 dias; nos primeiros `dias` de cada menstruação, `comprimidos` por dia. */
function diario(ciclos: number, dias: number, comprimidos: number): Registro[] {
  const regs: Registro[] = [];
  for (let c = 0; c <= ciclos; c++) {
    const inicio = somarDias("2026-01-01", 28 * c);
    for (let d = 0; d < 5; d++) {
      regs.push({ data: somarDias(inicio, d), fluxo: 3, sintomas: {}, ...(d < dias && comprimidos ? { analgesicos: comprimidos } : {}) });
    }
  }
  return regs;
}

it("conta dias e comprimidos por ciclo", () => {
  const ciclos = encontrarCiclos(diario(2, 3, 2));
  expect(ciclos[0]).toMatchObject({ diasComAnalgesico: 3, comprimidos: 6 });
});

it("resume só os ciclos completos e avisa quando é todo ciclo, vários dias", () => {
  const r = resumoAnalgesicos(encontrarCiclos(diario(3, 3, 2)))!;
  expect(r).toEqual({ ciclosComRegistro: 3, ciclosCompletos: 3, mediaDias: 3, mediaComprimidos: 6, vale_conversar: true });
  expect(fraseAnalgesicos(r)).toContain("vale conversar na consulta");
});

it("um ou dois dias de remédio não acendem o aviso", () => {
  const r = resumoAnalgesicos(encontrarCiclos(diario(3, 1, 1)))!;
  expect(r.vale_conversar).toBe(false);
  expect(fraseAnalgesicos(r)).toBe("Tomou remédio para dor em 3 de 3 ciclo(s), em média 1 dia(s) e 1 comprimido(s) por ciclo.");
});

it("sem comprimido anotado não há resumo; a planilha ganha a coluna", () => {
  const regs = diario(2, 0, 0);
  expect(resumoAnalgesicos(encontrarCiclos(regs))).toBeNull();
  const csv = diarioEmCsv(diario(1, 1, 2));
  expect(csv.split("\r\n")[0]).toContain("Comprimidos para dor");
  expect(csv.split("\r\n")[1].split(";")[3]).toBe("2");
});
