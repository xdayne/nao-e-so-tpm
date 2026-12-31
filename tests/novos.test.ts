import { expect, it } from "vitest";
import { somarDias, type Registro } from "../src/motor/ciclos.ts";
import { fraseNovos, sintomasNovos } from "../src/motor/novos.ts";

/** n ciclos de 28 dias com cólica; `extra` entra no dia 10 do ciclo `noCiclo`. */
function diario(n: number, extra?: { id: string; nota: number; noCiclo: number }): Registro[] {
  const r: Registro[] = [];
  for (let c = 0; c < n; c++) {
    const inicio = somarDias("2026-01-01", c * 28);
    for (let d = 0; d < 28; d++) {
      const s: Record<string, number> = d < 2 ? { colica: 2 } : {};
      if (extra && c === extra.noCiclo && d === 10) s[extra.id] = extra.nota;
      r.push({ data: somarDias(inicio, d), fluxo: d < 4 ? 3 : 0, sintomas: s });
    }
  }
  return r;
}

it("acha sintoma que nunca tinha aparecido", () => {
  const n = sintomasNovos(diario(4, { id: "dor_relacao", nota: 2, noCiclo: 3 }));
  expect(n).toEqual([{ id: "dor_relacao", nome: "Dor na relação sexual", desde: "2026-04-05" }]);
  expect(fraseNovos(n)).toContain("dor na relação sexual (desde 05/04)");
});

it("ignora o que já aparecia antes, o que é leve e quando falta histórico", () => {
  expect(sintomasNovos(diario(4, { id: "colica", nota: 3, noCiclo: 3 }))).toEqual([]);
  expect(sintomasNovos(diario(4, { id: "dor_relacao", nota: 1, noCiclo: 3 }))).toEqual([]);
  expect(sintomasNovos(diario(2, { id: "dor_relacao", nota: 3, noCiclo: 1 }))).toEqual([]);
  expect(fraseNovos([])).toBeNull();
});

it("índice lê os títulos com id e só aparece com 4 ou mais partes", async () => {
  const { indice, navIndice } = await import("../src/motor/indice.ts");
  const html = '<h2 id="t-a">Um</h2><h2>Sem id</h2><h2 id="t-b">Dois</h2><h2 id="t-c">Três</h2><h2 id="t-d">Quatro</h2>';
  expect(indice(html).map((i) => i.id)).toEqual(["t-a", "t-b", "t-c", "t-d"]);
  expect(navIndice(indice(html))).toContain('<a href="#t-b" data-rolar="t-b">Dois</a>');
  expect(navIndice(indice(html).slice(0, 3))).toBe("");
});
