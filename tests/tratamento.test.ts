import { expect, it } from "vitest";
import { somarDias, type Registro } from "../src/motor/ciclos.ts";
import { compararTratamento, linhasTratamento } from "../src/motor/tratamento.ts";

const dias = (inicio: string, n: number, sintomas: Record<string, number>): Registro[] =>
  Array.from({ length: n }, (_, i) => ({ data: somarDias(inicio, i), fluxo: 0, sintomas }));

it("compara a média antes e depois e diz o que melhorou e o que piorou", () => {
  const regs = [
    ...dias("2026-01-01", 20, { irritabilidade: 3, tristeza: 1, cansaco: 0 }),
    ...dias("2026-01-21", 20, { irritabilidade: 1, tristeza: 1, cansaco: 2 }),
  ];
  const c = compararTratamento(regs, "2026-01-21")!;
  expect(c.diasAntes).toBe(20);
  expect(c.diasDepois).toBe(20);
  const por = Object.fromEntries(c.sintomas.map((s) => [s.id, s]));
  expect(por.irritabilidade).toMatchObject({ antes: 3, depois: 1, direcao: "melhorou" });
  expect(por.cansaco).toMatchObject({ antes: 0, depois: 2, direcao: "piorou" });
  expect(por.tristeza.direcao).toBe("parecido");
  expect(c.sintomas[2].id).toBe("tristeza"); // a maior mudança vem primeiro
});

it("dia sem o sintoma conta como zero", () => {
  const regs = [...dias("2026-01-01", 5, { ansiedade: 2 }), ...dias("2026-01-06", 5, {}), ...dias("2026-01-11", 10, {})];
  expect(compararTratamento(regs, "2026-01-11")!.sintomas[0]).toMatchObject({ antes: 1, depois: 0 });
});

it("precisa de pelo menos 7 dias de cada lado", () => {
  const regs = [...dias("2026-01-01", 6, { insonia: 2 }), ...dias("2026-01-07", 20, { insonia: 0 })];
  expect(compararTratamento(regs, "2026-01-07")).toBeNull();
});

it("ignora o que ficou mais de 90 dias antes do início", () => {
  const regs = [...dias("2025-01-01", 30, { insonia: 3 }), ...dias("2026-01-01", 10, { insonia: 1 }), ...dias("2026-01-11", 10, { insonia: 1 })];
  const c = compararTratamento(regs, "2026-01-11")!;
  expect(c.diasAntes).toBe(10);
  expect(c.sintomas[0].direcao).toBe("parecido");
});

it("gera linhas para o texto da consulta", () => {
  const regs = [...dias("2026-01-01", 10, { irritabilidade: 3 }), ...dias("2026-01-11", 10, { irritabilidade: 1 })];
  const l = linhasTratamento(compararTratamento(regs, "2026-01-11")!, "fluoxetina");
  expect(l[0]).toBe("ANTES E DEPOIS DO TRATAMENTO (fluoxetina), iniciado em 11/01/2026");
  expect(l[2]).toBe("- Irritação ou raiva fácil: 3,0 antes, 1,0 depois (melhorou)");
});
