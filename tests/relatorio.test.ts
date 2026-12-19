import { expect, it } from "vitest";
import { avaliar } from "../src/motor/avaliar.ts";
import { resumoTexto, sintomasRegistrados } from "../src/motor/relatorio.ts";
import { diario } from "./casos.ts";

it("resumo traz códigos, hipóteses com fonte e aviso de que não é diagnóstico", () => {
  const regs = diario({ duracoes: [28, 28, 28], menstruacao: { colica: 3, dor_evacuar: 2 }, diasExtras: { 12: { dor_relacao: 2 } } });
  const perfil = { idade: 30, idadePrimeiraMenstruacao: 12 };
  const texto = resumoTexto(avaliar(regs, perfil), perfil, regs);
  expect(texto).toContain("HP:0100607 / X02");
  expect(texto).toContain("Endometriose");
  expect(texto).toContain("ESHRE");
  expect(texto).toContain("Não é diagnóstico");
  expect(sintomasRegistrados(regs, perfil)[0].id).toBe("colica");
});

it("resumo traz o antes e depois quando há tratamento com dias suficientes", () => {
  const regs = diario({ duracoes: [28, 28, 28], menstruacao: { colica: 3 } });
  const meio = regs[Math.floor(regs.length / 2)].data;
  const perfil = { idade: 30, tratamento: { inicio: meio, nome: "anticoncepcional" } };
  const texto = resumoTexto(avaliar(regs, perfil), perfil, regs);
  expect(texto).toContain("ANTES E DEPOIS DO TRATAMENTO (anticoncepcional)");
  expect(resumoTexto(avaliar(regs, { idade: 30 }), { idade: 30 }, regs)).not.toContain("ANTES E DEPOIS");
});
