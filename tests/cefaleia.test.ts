import { describe, expect, it } from "vitest";
import { avaliar } from "../src/motor/avaliar.ts";
import { resumoTexto } from "../src/motor/relatorio.ts";
import { cefaleiaMenstrual, fraseCefaleia } from "../src/motor/cefaleia.ts";
import { somarDias, type Registro } from "../src/motor/ciclos.ts";

/** 3 ciclos de 28 dias a partir de 01/01, todos os dias anotados; `dor` diz em que dias (offset do início) dói. */
function diario(dorNoCiclo: (ciclo: number, dia: number) => number, ciclos = 3): Registro[] {
  const regs: Registro[] = [];
  for (let i = 0; i < ciclos * 28 + 5; i++) {
    const ciclo = Math.floor(i / 28);
    const dia = i % 28; // 0 = 1º dia da menstruação
    regs.push({
      data: somarDias("2026-01-01", i),
      fluxo: dia < 5 ? 3 : 0,
      sintomas: { dor_cabeca: dorNoCiclo(ciclo, dia) },
    });
  }
  return regs;
}

describe("dor de cabeça ligada à menstruação (ICHD-3)", () => {
  it("só na janela em 2 de 3 ciclos é o padrão menstrual", () => {
    const r = cefaleiaMenstrual(diario((c, d) => (c !== 1 && d === 1 ? 3 : 0)));
    expect(r).toEqual({ padrao: "menstrual", ciclosAvaliados: 3, ciclosComDor: 2, diasForaDaJanela: 0 });
    expect(fraseCefaleia(r)).toContain("2 de 3 ciclos");
    expect(fraseCefaleia(r)).toContain("aura");
  });

  it("os dois dias antes da menstruação também contam", () => {
    const r = cefaleiaMenstrual(diario((_c, d) => (d === 26 ? 2 : 0), 4));
    expect(r.padrao).toBe("menstrual");
  });

  it("dor também em outros dias é o padrão relacionado", () => {
    const r = cefaleiaMenstrual(diario((_c, d) => (d === 0 || d === 14 ? 2 : 0)));
    expect(r.padrao).toBe("relacionada");
    expect(r.diasForaDaJanela).toBeGreaterThanOrEqual(2);
  });

  it("dor leve ou só fora da janela não forma padrão", () => {
    expect(cefaleiaMenstrual(diario((_c, d) => (d === 1 ? 1 : 0))).padrao).toBe("nao");
    expect(fraseCefaleia(cefaleiaMenstrual(diario((_c, d) => (d === 14 ? 3 : 0))))).toBeNull();
  });

  it("precisa de 3 ciclos com a janela toda anotada", () => {
    const regs = diario((_c, d) => (d === 1 ? 3 : 0)).filter((r) => r.data !== somarDias("2026-01-01", 29));
    const r = cefaleiaMenstrual(regs);
    expect(r.padrao).toBe("sem_dados");
    expect(r.ciclosAvaliados).toBe(2);
  });
});

describe("no resumo da consulta", () => {
  it("entra a linha de dor de cabeça", () => {
    const regs = diario((_c, d) => (d === 1 ? 3 : 0));
    const texto = resumoTexto(avaliar(regs, { idade: 30 }), { idade: 30 }, regs);
    expect(texto).toContain("Dor de cabeça: Dor de cabeça moderada ou forte perto da menstruação");
  });
});
