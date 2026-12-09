import { describe, expect, it } from "vitest";
import { ALARMES, SINTOMAS } from "../src/motor/catalogo.ts";
import { MODELO, esquema, mapearTexto, type ClienteClaude } from "../src/ia/mapear.ts";

function falso(resposta: { stop_reason: string; texto?: string } | Error) {
  const chamadas: Record<string, unknown>[] = [];
  const cliente: ClienteClaude = {
    beta: {
      messages: {
        async create(params) {
          chamadas.push(params);
          if (resposta instanceof Error) throw resposta;
          return {
            stop_reason: resposta.stop_reason,
            content: resposta.texto ? [{ type: "text", text: resposta.texto }] : [],
          };
        },
      },
    },
  };
  return { cliente, chamadas };
}

const relato = "Tenho uma cólica que desce pra perna e dói pra evacuar. Ando muito cansada.";

describe("IA: texto livre para sintomas", () => {
  it("monta o pedido com schema fechado no catálogo e fallback", async () => {
    const { cliente, chamadas } = falso({
      stop_reason: "end_turn",
      texto: JSON.stringify({
        sugestoes: [
          { sintoma: "colica", intensidade: 3, trecho: "cólica que desce pra perna" },
          { sintoma: "dor_evacuar", intensidade: null, trecho: "dói pra evacuar" },
          { sintoma: "cansaco", intensidade: 2, trecho: "muito cansada" },
        ],
        alarmes: [],
        fora_do_catalogo: ["dor que irradia para a perna"],
      }),
    });
    const r = await mapearTexto(relato, SINTOMAS, ALARMES, cliente);
    expect(r.ok).toBe(true);
    expect(r.sugestoes.map((s) => s.sintoma)).toEqual(["colica", "dor_evacuar", "cansaco"]);

    const p = chamadas[0] as any;
    expect(p.model).toBe(MODELO);
    expect(p.fallbacks).toBe("default");
    expect(p.betas).toContain("server-side-fallback-2026-07-01");
    const enumSintomas = p.output_config.format.schema.properties.sugestoes.items.properties.sintoma.enum;
    expect(enumSintomas).toEqual(SINTOMAS.map((s) => s.id));
  });

  it("descarta id inventado e trecho que não está no relato", async () => {
    const { cliente } = falso({
      stop_reason: "end_turn",
      texto: JSON.stringify({
        sugestoes: [
          { sintoma: "endometriose", intensidade: 3, trecho: "cólica" },
          { sintoma: "tristeza", intensidade: 2, trecho: "estou deprimida" },
          { sintoma: "colica", intensidade: 3, trecho: "Cólica" },
        ],
        alarmes: ["alarme_inventado"],
        fora_do_catalogo: [],
      }),
    });
    const r = await mapearTexto(relato, SINTOMAS, ALARMES, cliente);
    expect(r.sugestoes.map((s) => s.sintoma)).toEqual(["colica"]);
    expect(r.alarmes).toEqual([]);
  });

  it("repassa alarme reconhecido no texto", async () => {
    const { cliente } = falso({
      stop_reason: "end_turn",
      texto: JSON.stringify({ sugestoes: [], alarmes: ["pensamento_se_machucar"], fora_do_catalogo: [] }),
    });
    const r = await mapearTexto("às vezes penso em sumir", SINTOMAS, ALARMES, cliente);
    expect(r.alarmes).toEqual(["pensamento_se_machucar"]);
  });

  it("recusa, erro de rede, texto vazio e texto longo não quebram", async () => {
    expect((await mapearTexto(relato, SINTOMAS, ALARMES, falso({ stop_reason: "refusal" }).cliente)).ok).toBe(false);
    expect((await mapearTexto(relato, SINTOMAS, ALARMES, falso(new TypeError("rede")).cliente)).motivo).toContain(
      "TypeError",
    );
    const { cliente, chamadas } = falso({ stop_reason: "end_turn", texto: "{}" });
    expect((await mapearTexto("   ", SINTOMAS, ALARMES, cliente)).ok).toBe(false);
    expect((await mapearTexto("x".repeat(2001), SINTOMAS, ALARMES, cliente)).ok).toBe(false);
    expect(chamadas).toEqual([]);
  });

  it("o schema só aceita intensidade de 0 a 3", () => {
    const s = esquema(SINTOMAS, ALARMES) as any;
    expect(s.properties.sugestoes.items.properties.intensidade.anyOf[0].enum).toEqual([0, 1, 2, 3]);
  });
});
