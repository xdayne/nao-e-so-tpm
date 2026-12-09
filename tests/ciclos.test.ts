import { describe, expect, it } from "vitest";
import { classificarPadrao, encontrarCiclos, padraoPorFase } from "../src/motor/ciclos.ts";
import { diario } from "./casos.ts";

describe("ciclos", () => {
  it("encontra início e duração dos ciclos", () => {
    const c = encontrarCiclos(diario({ duracoes: [28, 31, 26] }));
    expect(c.map((x) => x.duracao)).toEqual([28, 31, 26, null]);
    expect(c[0].diasDeMenstruacao).toBe(5);
  });

  it("escape isolado não abre ciclo novo", () => {
    const regs = diario({ duracoes: [28, 28] });
    regs[14].fluxo = 2; // sangramento no meio do ciclo, 14 dias depois
    expect(encontrarCiclos(regs).length).toBe(4);
    regs[14].fluxo = 1; // escape (fluxo 1) não conta
    expect(encontrarCiclos(regs).length).toBe(3);
  });

  it("separa padrão só pré-menstrual de padrão contínuo", () => {
    const luteo = diario({ duracoes: [28, 28, 28], pre: { irritabilidade: 3 } });
    const p = padraoPorFase(luteo, "irritabilidade");
    expect(p.ciclosAvaliados).toBe(3);
    expect(classificarPadrao(p)).toBe("luteo");

    const continuo = diario({ duracoes: [28, 28, 28], sempre: { tristeza: 2 }, pre: { tristeza: 3 } });
    expect(classificarPadrao(padraoPorFase(continuo, "tristeza"))).toBe("continuo_com_piora");

    const igual = diario({ duracoes: [28, 28, 28], sempre: { ansiedade: 2 } });
    expect(classificarPadrao(padraoPorFase(igual, "ansiedade"))).toBe("continuo");
  });

  it("sem ciclo completo não há padrão", () => {
    expect(classificarPadrao(padraoPorFase(diario({ duracoes: [28] }).slice(0, 20), "tristeza"))).toBe(
      "sem_dados",
    );
  });
});
