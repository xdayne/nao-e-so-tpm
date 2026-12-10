import { describe, expect, it } from "vitest";
import { avaliar, sinaisDerivados } from "../src/motor/avaliar.ts";
import { encontrarCiclos, LIMITE_PBAC, pontosPBAC, type ContagemPBAC, type Registro } from "../src/motor/ciclos.ts";
import { resumoTexto } from "../src/motor/relatorio.ts";
import { diario } from "./casos.ts";

const vazio: ContagemPBAC = { externo: [0, 0, 0], interno: [0, 0, 0], coagulosPequenos: 0, coagulosGrandes: 0, vazamentos: 0 };

/** Fluxo marcado só como "moderado", mas com absorventes encharcados contados nos 3 primeiros dias. */
function comContagem(regs: Registro[], porDia: ContagemPBAC): Registro[] {
  const inicios = new Set(encontrarCiclos(regs).map((c) => c.inicio));
  return regs.map((r) => {
    const noInicio = [...inicios].some((i) => r.data >= i && Date.parse(r.data) - Date.parse(i) < 3 * 86_400_000);
    return noInicio ? { ...r, pbac: porDia } : r;
  });
}

describe("escala PBAC", () => {
  it("pontua como Higham 1990: 1/5/20 externo, 1/5/10 interno, coágulos 1/5, vazamento 5", () => {
    expect(pontosPBAC({ externo: [1, 1, 1], interno: [1, 1, 1], coagulosPequenos: 2, coagulosGrandes: 1, vazamentos: 1 })).toBe(
      1 + 5 + 20 + 1 + 5 + 10 + 2 + 5 + 5,
    );
    expect(pontosPBAC({ ...vazio, externo: [-3, 1.7, Number.NaN] })).toBe(5);
  });

  it("soma por ciclo e marca sangramento intenso acima de 100, mesmo com fluxo marcado como moderado", () => {
    const porDia = { ...vazio, externo: [0, 1, 2] as [number, number, number] }; // 45 pontos/dia
    const regs = comContagem(diario({ duracoes: [28, 28] }), porDia);
    const ciclos = encontrarCiclos(regs);
    expect(ciclos[0].pbac).toBe(135);
    expect(ciclos[0].diasIntensos).toBe(0);
    expect(sinaisDerivados(ciclos, { idade: 30 }).has("fluxo_intenso")).toBe(true);

    const leve = encontrarCiclos(comContagem(diario({ duracoes: [28, 28] }), { ...vazio, externo: [2, 1, 0] }));
    expect(leve[0].pbac).toBeLessThanOrEqual(LIMITE_PBAC);
    expect(sinaisDerivados(leve, { idade: 30 }).has("fluxo_intenso")).toBe(false);
  });

  it("ciclo sem contagem fica sem PBAC e o resumo para a consulta mostra os pontos", () => {
    expect(encontrarCiclos(diario({ duracoes: [28] }))[0].pbac).toBeNull();
    const regs = comContagem(diario({ duracoes: [28, 28], sempre: { cansaco: 2 } }), { ...vazio, externo: [0, 1, 2] });
    const perfil = { idade: 30 };
    const texto = resumoTexto(avaliar(regs, perfil), perfil, regs);
    expect(texto).toContain("Escala PBAC por ciclo (pontos): 135");
    expect(texto).toContain("Higham");
  });
});
