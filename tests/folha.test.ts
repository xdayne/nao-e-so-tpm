import { expect, it } from "vitest";
import { SINTOMAS } from "../src/motor/catalogo.ts";
import { ORDEM_GRUPOS, linhasFolha } from "../src/motor/folha.ts";

it("folha de papel tem todos os sintomas do diário, e só eles, agrupados", () => {
  const linhas = linhasFolha();
  const doDiario = SINTOMAS.filter((s) => s.tipo === "diario").map((s) => s.id).sort();
  expect(linhas.map((l) => l.id).sort()).toEqual(doDiario);
  const grupos = linhas.map((l) => ORDEM_GRUPOS.indexOf(l.grupo));
  expect(grupos).toEqual([...grupos].sort((a, b) => a - b));
  expect(linhas[0].grupo).toBe("sangramento");
});
