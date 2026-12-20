import { expect, it } from "vitest";
import { avaliarRegularidade, type Ciclo } from "../src/motor/ciclos.ts";

const ciclo = (duracao: number | null, dias = 5): Ciclo => ({ inicio: "2026-01-01", duracao, diasDeMenstruacao: dias, diasIntensos: 0, pbac: null, diasComAnalgesico: 0, comprimidos: 0 });

it("precisa de 3 ciclos completos", () => {
  expect(avaliarRegularidade([ciclo(28), ciclo(29), ciclo(null)], 30)).toBeNull();
});

it("ciclos dentro do esperado não geram achados", () => {
  const r = avaliarRegularidade([ciclo(27), ciclo(30), ciclo(29), ciclo(null)], 30)!;
  expect(r).toMatchObject({ mediana: 29, variacao: 3, frequencia: "normal", regular: true, achados: [] });
});

it("aponta ciclos longos, irregulares e menstruação longa", () => {
  const r = avaliarRegularidade([ciclo(35), ciclo(52), ciclo(41, 10)], 30)!;
  expect(r.frequencia).toBe("infrequente");
  expect(r.regular).toBe(false);
  expect(r.achados).toHaveLength(3);
  expect(r.achados[0]).toContain("mediana de 41 dias");
});

it("tolera variação de até 9 dias entre 18 e 25 anos", () => {
  const ciclos = [ciclo(25), ciclo(33), ciclo(29)];
  expect(avaliarRegularidade(ciclos, 22)!.regular).toBe(true);
  expect(avaliarRegularidade(ciclos, 30)!.regular).toBe(false);
});

it("ciclos curtos", () => {
  expect(avaliarRegularidade([ciclo(21), ciclo(22), ciclo(20)], 35)!.frequencia).toBe("frequente");
});
