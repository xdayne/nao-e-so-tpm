import { describe, expect, it } from "vitest";
import { ALARMES, QUADROS, SINTOMAS, sintomaPorId } from "../src/motor/catalogo.ts";
import hpo from "../catalogo/hpo-rotulos.json";

describe("catálogo", () => {
  it("ids únicos", () => {
    for (const lista of [SINTOMAS, QUADROS, ALARMES]) {
      const ids = lista.map((x) => x.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("todo código HPO existe na versão oficial registrada", () => {
    const rotulos = hpo.rotulos as Record<string, string>;
    for (const s of SINTOMAS) expect(rotulos[s.hpo], s.id).toBeTruthy();
  });

  it("códigos CIAP-2 no formato do capítulo + 2 dígitos", () => {
    const ciaps = [...SINTOMAS.map((s) => s.ciap), ...QUADROS.map((q) => q.ciap)].filter(Boolean);
    for (const c of ciaps) expect(c).toMatch(/^[A-Z]\d{2}$/);
  });

  it("todo quadro usa sintomas que existem, tem sinal essencial, próximos passos e fonte", () => {
    for (const q of QUADROS) {
      for (const s of q.sinais) expect(sintomaPorId.has(s.sintoma), `${q.id}:${s.sintoma}`).toBe(true);
      expect(q.sinais.some((s) => s.essencial), q.id).toBe(true);
      expect(q.proximos_passos.length, q.id).toBeGreaterThan(0);
      expect(q.fontes.length, q.id).toBeGreaterThan(0);
      for (const s of q.sinais) expect([1, 2, 3]).toContain(s.peso);
    }
  });

  it("todo alarme diz o que fazer e com que urgência", () => {
    for (const a of ALARMES) {
      expect(a.mensagem.length).toBeGreaterThan(20);
      expect(["agora", "hoje", "dias"]).toContain(a.urgencia);
    }
  });
});
