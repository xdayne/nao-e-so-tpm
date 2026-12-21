import { expect, it } from "vitest";
import { avaliar } from "../src/motor/avaliar.ts";
import { QUADROS } from "../src/motor/catalogo.ts";
import { GERAIS, MAX_SUGERIDAS, POR_QUADRO, perguntasProprias, perguntasSugeridas } from "../src/motor/perguntas.ts";
import { resumoTexto } from "../src/motor/relatorio.ts";
import { diario } from "./casos.ts";

it("todo quadro do catálogo tem pergunta sugerida", () => {
  for (const q of QUADROS) expect(POR_QUADRO[q.id], q.id).toBeTruthy();
});

it("sugere as perguntas das hipóteses e as gerais, sem repetir", () => {
  const regs = diario({ duracoes: [28, 28, 28], menstruacao: { colica: 3, dor_evacuar: 2 }, diasExtras: { 12: { dor_relacao: 2 } } });
  const av = avaliar(regs, { idade: 30 });
  const q = perguntasSugeridas(av);
  expect(q).toContain("Essa cólica pode ser endometriose?");
  expect(q.slice(-GERAIS.length)).toEqual(GERAIS.slice(0, Math.min(GERAIS.length, MAX_SUGERIDAS)));
  expect(new Set(q).size).toBe(q.length);
  expect(q.length).toBeLessThanOrEqual(MAX_SUGERIDAS);
});

it("sem hipótese, ficam as gerais", () => {
  expect(perguntasSugeridas(avaliar([], { idade: 30 }))).toEqual(GERAIS);
});

it("perguntas da pessoa: uma por linha, limpas", () => {
  expect(perguntasProprias("- Posso engravidar?\n\n• Posso engravidar?\n  Preciso de exame?  ")).toEqual(["Posso engravidar?", "Preciso de exame?"]);
});

it("as da pessoa vêm antes no texto da consulta", () => {
  const perfil = { idade: 30, perguntas: ["Posso tomar ibuprofeno todo mês?"] };
  const t = resumoTexto(avaliar([], perfil), perfil, []);
  const i = t.indexOf("PERGUNTAS PARA A CONSULTA");
  expect(t.slice(i)).toContain("- Posso tomar ibuprofeno todo mês?\n- O que mais pode explicar");
});
