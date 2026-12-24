import { expect, it } from "vitest";
import { avaliar } from "../src/motor/avaliar.ts";
import { fraseDestaque, maisPioramAntes } from "../src/motor/destaques.ts";
import { resumoTexto } from "../src/motor/relatorio.ts";
import { diario } from "./casos.ts";

it("ordena pela piora antes da menstruação e para em 3", () => {
  const regs = diario({
    duracoes: [28, 28, 28],
    pre: { irritabilidade: 3, inchaco: 2, dor_mamas: 1, tristeza: 1 }, // empate fica na ordem do catálogo
    sempre: { cansaco: 2 },
  });
  const d = maisPioramAntes(regs);
  expect(d.map((x) => x.id)).toEqual(["irritabilidade", "inchaco", "tristeza"]);
  expect(d[0]).toMatchObject({ antes: 3, depois: 0 });
  expect(fraseDestaque(d[0])).toBe("Irritação ou raiva fácil: 3 na semana antes e 0 na semana depois (de 0 a 3).");
});

it("sintoma igual o mês todo não entra, e é preciso 2 ciclos", () => {
  expect(maisPioramAntes(diario({ duracoes: [28, 28, 28], sempre: { cansaco: 3 } }))).toEqual([]);
  expect(maisPioramAntes(diario({ duracoes: [28], pre: { irritabilidade: 3 } }))).toEqual([]);
});

it("entra no resumo da consulta", () => {
  const regs = diario({ duracoes: [28, 28, 28], pre: { irritabilidade: 3 } });
  const texto = resumoTexto(avaliar(regs, { idade: 30 }), { idade: 30 }, regs);
  expect(texto).toContain("O que mais piora antes da menstruação: Irritação ou raiva fácil: 3 na semana antes");
});
