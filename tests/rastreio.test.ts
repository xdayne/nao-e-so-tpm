import { expect, it } from "vitest";
import { mamografia, preventivo, rastreio, somarAnos } from "../src/motor/rastreio.ts";

const HOJE = "2026-12-22";

it("soma anos, inclusive 29 de fevereiro", () => {
  expect(somarAnos("2024-02-29", 1)).toBe("2025-02-28");
  expect(somarAnos("2023-06-10", 3)).toBe("2026-06-10");
});

it("preventivo: faixa de 25 a 64", () => {
  expect(preventivo(22, {}, HOJE).situacao).toBe("fora_da_faixa");
  expect(preventivo(70, {}, HOJE).situacao).toBe("fora_da_faixa");
  expect(preventivo(30, {}, HOJE).situacao).toBe("fazer");
});

it("papanicolau: anual nos 2 primeiros, depois a cada 3 anos", () => {
  expect(preventivo(30, { ultimoPreventivo: "2026-03-01", preventivosNormais: 1 }, HOJE)).toMatchObject({ situacao: "em_dia", proxima: "2027-03-01" });
  expect(preventivo(30, { ultimoPreventivo: "2024-03-01", preventivosNormais: 3 }, HOJE)).toMatchObject({ situacao: "em_dia", proxima: "2027-03-01" });
  expect(preventivo(30, { ultimoPreventivo: "2023-03-01", preventivosNormais: 3 }, HOJE)).toMatchObject({ situacao: "atrasado", proxima: "2026-03-01" });
});

it("DNA-HPV: a cada 5 anos", () => {
  expect(preventivo(40, { ultimoPreventivo: "2023-05-05", tipoPreventivo: "dna_hpv" }, HOJE)).toMatchObject({ situacao: "em_dia", proxima: "2028-05-05" });
});

it("mamografia: conversa dos 40 aos 49, a cada 2 anos dos 50 aos 74", () => {
  expect(mamografia(35, {}, HOJE).situacao).toBe("fora_da_faixa");
  expect(mamografia(45, {}, HOJE).situacao).toBe("conversar");
  expect(mamografia(55, { ultimaMamografia: "2024-12-01" }, HOJE)).toMatchObject({ situacao: "atrasado", proxima: "2026-12-01" });
  expect(mamografia(55, { ultimaMamografia: "2025-01-10" }, HOJE).situacao).toBe("em_dia");
  expect(mamografia(80, {}, HOJE).situacao).toBe("fora_da_faixa");
  expect(rastreio(55, {}, HOJE).map((i) => i.situacao)).toEqual(["fazer", "fazer"]);
});

it("entra no texto da consulta quando há datas", async () => {
  const { avaliar } = await import("../src/motor/avaliar.ts");
  const { resumoTexto } = await import("../src/motor/relatorio.ts");
  const perfil = { idade: 52, rastreio: { ultimaMamografia: "2025-06-01" } };
  const t = resumoTexto(avaliar([], perfil), perfil, [], HOJE);
  expect(t).toContain("EXAMES DE ROTINA");
  expect(t).toContain("- Mamografia: Em dia. Próximo por volta de 01/06/2027. A cada 2 anos dos 50 aos 74.");
});
