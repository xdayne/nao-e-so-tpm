import { describe, expect, it } from "vitest";
import { avaliar } from "../src/motor/avaliar.ts";
import { somarDias, type Registro } from "../src/motor/ciclos.ts";
import { resumoTexto } from "../src/motor/relatorio.ts";
import { emTrintaSegundos } from "../src/motor/trinta.ts";

function diario(n: number): Registro[] {
  const r: Registro[] = [];
  for (let c = 0; c < n; c++) {
    const inicio = somarDias("2026-01-01", c * 28);
    for (let d = 0; d < 28; d++) {
      const antes = d >= 21;
      r.push({ data: somarDias(inicio, d), fluxo: d < 4 ? 3 : 0, sintomas: { irritabilidade: antes ? 3 : 0 }, atrapalhou: d === 26 });
    }
  }
  r.push({ data: somarDias("2026-01-01", n * 28), fluxo: 3, sintomas: {} });
  return r;
}

describe("resumo em 30 segundos", () => {
  it("sem dados: diz o que tem, sem inventar", () => {
    const l = emTrintaSegundos(avaliar([], { idade: 30 }), { idade: 30 }, []);
    expect(l).toEqual(["Anotei 0 dia(s) e 0 ciclo(s), sem hipótese forte até agora."]);
  });

  it("no máximo 3 frases, e o sintoma que mais piora entra", () => {
    const regs = diario(3);
    const p = { idade: 30 };
    const l = emTrintaSegundos(avaliar(regs, p), p, regs);
    expect(l.length).toBeLessThanOrEqual(3);
    expect(l.join(" ")).toContain("O que mais piora antes da menstruação: ");
  });

  it("alarme vem primeiro", () => {
    const p = { idade: 30, alarmes: ["febre_dor_pelvica"] };
    const av = avaliar([], p);
    expect(av.alarmes.length).toBe(1);
    expect(emTrintaSegundos(av, p, [])[0]).toMatch(/^Sinal de alarme: /);
  });

  it("aparece no topo do texto da consulta", () => {
    const regs = diario(3);
    const p = { idade: 30 };
    const t = resumoTexto(avaliar(regs, p), p, regs, "2026-04-01");
    const i = t.indexOf("EM 30 SEGUNDOS");
    expect(i).toBeGreaterThan(0);
    expect(i).toBeLessThan(t.indexOf("Idade:"));
  });
});
