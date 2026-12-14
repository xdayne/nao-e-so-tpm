import { expect, it } from "vitest";
import { SINTOMAS } from "../src/motor/catalogo.ts";
import { diarioEmCsv } from "../src/motor/planilha.ts";

it("uma linha por dia em ordem, coluna por sintoma do diário, PBAC somado", () => {
  const csv = diarioEmCsv([
    { data: "2026-12-02", fluxo: 0, sintomas: { cansaco: 2 } },
    {
      data: "2026-12-01", fluxo: 4, sintomas: { colica: 3 },
      pbac: { externo: [0, 0, 2], interno: [0, 0, 0], coagulosPequenos: 0, coagulosGrandes: 1, vazamentos: 0 },
    },
  ]);
  expect(csv.startsWith("﻿Data;Menstruação;PBAC (pontos);")).toBe(true);
  const linhas = csv.trim().split("\r\n");
  expect(linhas).toHaveLength(3);
  const cab = linhas[0].split(";");
  expect(cab).toHaveLength(3 + SINTOMAS.filter((s) => s.tipo === "diario").length);
  const l1 = linhas[1].split(";");
  expect(l1.slice(0, 3)).toEqual(["2026-12-01", "Intenso", "45"]);
  expect(l1[cab.findIndex((c) => c.startsWith("Cólica menstrual"))]).toBe("3");
  expect(linhas[2].split(";")[2]).toBe("");
});
