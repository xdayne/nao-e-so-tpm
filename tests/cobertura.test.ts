import { expect, it } from "vitest";
import { avaliar } from "../src/motor/avaliar.ts";
import { resumoTexto } from "../src/motor/relatorio.ts";
import { somarDias } from "../src/motor/ciclos.ts";
import { cobertura, fraseCobertura } from "../src/motor/cobertura.ts";
import { diario } from "./casos.ts";

it("diário completo: tudo valendo", () => {
  const regs = diario({ duracoes: [28, 28, 28] }); // 2026-01-05 + 87 dias
  const hoje = regs[regs.length - 1].data;
  const c = cobertura(regs, hoje);
  expect(c).toEqual({ diasAnotados: 87, diasPossiveis: 87, semanasValendo: 6, semanasTotal: 6 });
  expect(fraseCobertura(c)).toBe("87 de 87 dias anotados (100%). Semanas antes e depois da menstruação com dados suficientes: 6 de 6.");
});

it("semana antes da menstruação vazia não vale", () => {
  const regs = diario({ duracoes: [28, 28, 28] });
  const sem = regs.filter((r) => !(r.data >= somarDias("2026-02-02", -7) && r.data < "2026-02-02"));
  const c = cobertura(sem, regs[regs.length - 1].data);
  expect(c.semanasValendo).toBe(5);
  expect(fraseCobertura(c)).toContain("Anotar a semana antes");
});

it("conta só os últimos 90 dias e avisa quando não há ciclo completo", () => {
  const regs = diario({ duracoes: [28, 28, 28, 28, 28] });
  expect(cobertura(regs, regs[regs.length - 1].data).diasPossiveis).toBe(90);
  expect(fraseCobertura(cobertura([{ data: "2026-01-01", fluxo: 3, sintomas: {} }], "2026-01-10"))).toContain("segundo ciclo");
  expect(fraseCobertura(cobertura([], "2026-01-10"))).toBe("Nenhum dia anotado ainda.");
});

it("entra no resumo da consulta", () => {
  const regs = diario({ duracoes: [28, 28] });
  const hoje = regs[regs.length - 1].data;
  expect(resumoTexto(avaliar(regs, { idade: 30 }), { idade: 30 }, regs, hoje)).toContain("Qualidade do diário: 59 de 59 dias anotados (100%).");
});

it("confirma a data salva e conta a sequência", async () => {
  const { diasSeguidos, fraseSalvo } = await import("../src/motor/cobertura.ts");
  const r = [{ data: "2026-12-27" }, { data: "2026-12-28" }, { data: "2026-12-29" }, { data: "2026-12-25" }];
  expect(diasSeguidos(r, "2026-12-29")).toBe(3);
  expect(fraseSalvo(r, "2026-12-29")).toBe("Dia 29/12 salvo. São 3 dias seguidos anotados.");
  expect(fraseSalvo(r, "2026-12-25")).toBe("Dia 25/12 salvo.");
});
