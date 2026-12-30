import { expect, it } from "vitest";
import type { Previsao } from "../src/motor/ciclos.ts";
import { linkWhatsApp, recadoFamilia } from "../src/motor/recado.ts";

const prev: Previsao = { proxima: "2027-01-10", cedo: "2027-01-08", tarde: "2027-01-12", semanaAntes: ["2027-01-03", "2027-01-09"], ciclosUsados: 3, irregular: false };
const d = (nome: string) => ({ id: nome, nome, antes: 2, depois: 0.5 });

it("monta o recado com as datas e o que piora", () => {
  const r = recadoFamilia(prev, [d("Irritabilidade"), d("Inchaço"), d("Cansaço")]);
  expect(r).toContain("de 03/01 a 09/01");
  expect(r).toContain("mais: irritabilidade; inchaço; cansaço.");
  expect(recadoFamilia(prev, [d("Irritabilidade")])).toContain("mais: irritabilidade.");
});

it("sem previsão ou sem padrão, não há recado", () => {
  expect(recadoFamilia(null, [d("Irritabilidade")])).toBeNull();
  expect(recadoFamilia(prev, [])).toBeNull();
  expect(linkWhatsApp("a b")).toBe("https://wa.me/?text=a%20b");
});
