import { expect, it } from "vitest";
import { avaliar } from "../src/motor/avaliar.ts";
import { somarDias } from "../src/motor/ciclos.ts";
import { fraseInterferencia, interferencia } from "../src/motor/interferencia.ts";
import { resumoTexto } from "../src/motor/relatorio.ts";
import { diario } from "./casos.ts";

const marcar = (regs: ReturnType<typeof diario>, datas: string[]) => regs.map((r) => (datas.includes(r.data) ? { ...r, atrapalhou: true } : r));

it("conta os dias marcados e onde caíram no ciclo", () => {
  const regs = diario({ duracoes: [28, 28, 28] }); // ciclos em 05/01, 02/02, 02/03 e 30/03
  const comDias = marcar(regs, [somarDias("2026-02-02", -2), somarDias("2026-03-02", -1), "2026-03-02", "2026-01-15"]);
  const i = interferencia(comDias)!;
  expect(i).toEqual({ ciclos: 3, dias: 4, naSemanaAntes: 2, naMenstruacao: 1 });
  expect(fraseInterferencia(i)).toBe(
    "Os sintomas atrapalharam trabalho, estudo, casa ou família em 4 dia(s) nos últimos 3 ciclo(s). 2 na semana antes da menstruação. 1 nos primeiros dias da menstruação.",
  );
});

it("sem dia marcado não há frase; sem ciclo completo não há conta", () => {
  expect(fraseInterferencia(interferencia(diario({ duracoes: [28, 28] }))!)).toBeNull();
  expect(interferencia([{ data: "2026-01-01", fluxo: 3, sintomas: {}, atrapalhou: true }])).toBeNull();
});

it("entra no resumo da consulta", () => {
  const regs = marcar(diario({ duracoes: [28, 28] }), ["2026-01-30"]);
  expect(resumoTexto(avaliar(regs, { idade: 30 }), { idade: 30 }, regs)).toContain("Impacto na vida: Os sintomas atrapalharam");
});
