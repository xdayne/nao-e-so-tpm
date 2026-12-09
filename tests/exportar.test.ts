import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { QUADROS, SINTOMAS } from "../src/motor/catalogo.ts";
import { gerarTsv } from "../scripts/exportar.ts";

it("o arquivo aberto anotacoes.tsv está em dia com o catálogo (rode npm run exportar)", () => {
  const salvo = readFileSync(new URL("../catalogo/anotacoes.tsv", import.meta.url), "utf8");
  expect(salvo).toBe(gerarTsv(QUADROS, SINTOMAS));
});
