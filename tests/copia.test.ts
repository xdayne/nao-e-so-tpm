import { expect, it } from "vitest";
import { lembreteCopia, MINIMO_DIAS, PRAZO_DIAS } from "../src/motor/copia.ts";

it("não incomoda quem anotou pouco", () => {
  expect(lembreteCopia(null, MINIMO_DIAS - 1, "2027-01-01")).toBeNull();
});

it("lembra quem nunca baixou cópia, com o número de dias anotados", () => {
  expect(lembreteCopia(null, 20, "2027-01-01")).toContain("já anotou 20 dias");
});

it("lembra de novo quando a última cópia tem 30 dias ou mais", () => {
  expect(lembreteCopia("2026-12-10", 40, "2027-01-01")).toBeNull();
  const t = lembreteCopia("2026-12-01", 40, "2027-01-01")!;
  expect(t).toContain("01/12/2026");
  expect(t).toContain(`há ${31} dias`);
  expect(PRAZO_DIAS).toBe(30);
});
