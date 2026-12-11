import { expect, it } from "vitest";
import { encontrarCiclos, preverProxima, somarDias } from "../src/motor/ciclos.ts";
import { diario } from "./casos.ts";

it("prevê pela mediana dos ciclos e dá a semana antes", () => {
  const regs = diario({ duracoes: [28, 30, 29] }, "2026-01-05");
  const ciclos = encontrarCiclos(regs);
  const inicioAtual = ciclos[ciclos.length - 1].inicio;
  const p = preverProxima(ciclos, somarDias(inicioAtual, 5))!;
  expect(p.proxima).toBe(somarDias(inicioAtual, 29));
  expect(p.semanaAntes).toEqual([somarDias(inicioAtual, 22), somarDias(inicioAtual, 28)]);
  expect(p.irregular).toBe(false);
  expect(p.ciclosUsados).toBe(3);
});

it("marca previsão incerta quando os ciclos variam mais de 7 dias", () => {
  const ciclos = encontrarCiclos(diario({ duracoes: [24, 38, 30] }));
  const p = preverProxima(ciclos, ciclos[ciclos.length - 1].inicio)!;
  expect(p.irregular).toBe(true);
  expect(p.tarde > p.proxima && p.cedo < p.proxima).toBe(true);
});

it("sem dois ciclos completos não prevê; atrasada anda com hoje", () => {
  expect(preverProxima(encontrarCiclos(diario({ duracoes: [28] })), "2026-02-10")).toBeNull();
  const ciclos = encontrarCiclos(diario({ duracoes: [28, 28] }));
  const tarde = somarDias(ciclos[ciclos.length - 1].inicio, 40);
  expect(preverProxima(ciclos, tarde)!.proxima).toBe(tarde);
});
