import { describe, expect, it } from "vitest";
import { avaliar, type Perfil } from "../src/motor/avaliar.ts";
import { diario } from "./casos.ts";

const ids = (r: ReturnType<typeof avaliar>) => r.hipoteses.map((h) => h.quadro.id);
const nivel = (r: ReturnType<typeof avaliar>, id: string) => r.hipoteses.find((h) => h.quadro.id === id)?.nivel;
const adulta: Perfil = { idade: 29, idadePrimeiraMenstruacao: 12 };

describe("casos simulados", () => {
  it("TDPM: humor forte só na semana antes, some depois", () => {
    const r = avaliar(
      diario({
        duracoes: [28, 28, 28],
        pre: { irritabilidade: 3, oscilacao_humor: 3, tristeza: 2, ansiedade: 2, inchaco: 2, dor_mamas: 2 },
      }),
      adulta,
    );
    expect(nivel(r, "tdpm")).toBe("vale_conversar");
    expect(ids(r)).not.toContain("piora_pre_menstrual");
    expect(r.hipoteses.find((h) => h.quadro.id === "tdpm")!.preliminar).toBe(false);
  });

  it("TDPM com um ciclo só fica como preliminar", () => {
    const r = avaliar(diario({ duracoes: [28], pre: { irritabilidade: 3, tristeza: 3, ansiedade: 3 } }), adulta);
    expect(r.hipoteses.find((h) => h.quadro.id === "tdpm")?.preliminar).toBe(true);
  });

  it("depressão de fundo que piora antes da menstruação não vira TDPM", () => {
    const r = avaliar(
      diario({
        duracoes: [28, 28, 28],
        sempre: { tristeza: 2, perda_interesse: 2, cansaco: 1 },
        pre: { tristeza: 3, perda_interesse: 3, irritabilidade: 2 },
      }),
      adulta,
    );
    expect(nivel(r, "piora_pre_menstrual")).toBe("vale_conversar");
    expect(ids(r)).not.toContain("tdpm");
  });

  it("endometriose: cólica forte, dor para evacuar e na relação", () => {
    const r = avaliar(
      diario({
        duracoes: [28, 28, 28],
        menstruacao: { colica: 3, dor_evacuar: 2 },
        diasExtras: { 12: { dor_relacao: 2 }, 15: { dor_pelvica: 2 } },
      }),
      adulta,
    );
    expect(ids(r)[0]).toBe("endometriose");
    expect(nivel(r, "endometriose")).toBe("vale_conversar");
  });

  it("SOP em adulta: ciclos longos com pelos e acne", () => {
    const r = avaliar(diario({ duracoes: [45, 52, 38] }), { ...adulta, sintomasPerfil: ["pelos", "acne"] });
    expect(nivel(r, "sop")).toBe("vale_conversar");
  });

  it("SOP em adolescente exige ciclo irregular E sinal de androgênio", () => {
    const teen: Perfil = { idade: 15, idadePrimeiraMenstruacao: 12 };
    expect(ids(avaliar(diario({ duracoes: [50, 55] }), teen))).not.toContain("sop");
    expect(ids(avaliar(diario({ duracoes: [50, 55] }), { ...teen, sintomasPerfil: ["pelos"] }))).toContain("sop");
  });

  it("no primeiro ano depois da primeira menstruação, ciclo irregular é esperado", () => {
    const r = avaliar(diario({ duracoes: [50, 55] }), { idade: 12, idadePrimeiraMenstruacao: 12, sintomasPerfil: ["acne"] });
    expect(ids(r)).not.toContain("sop");
  });

  it("perimenopausa aos 47 e insuficiência ovariana aos 35 com o mesmo quadro", () => {
    const d = diario({ duracoes: [24, 40, 26], sempre: { fogachos: 2, suor_noturno: 2, insonia: 1 } });
    const r47 = avaliar(d, { idade: 47, idadePrimeiraMenstruacao: 12 });
    expect(nivel(r47, "perimenopausa")).toBe("vale_conversar");
    expect(ids(r47)).not.toContain("insuficiencia_ovariana");

    const r35 = avaliar(d, { idade: 35, idadePrimeiraMenstruacao: 12 });
    expect(ids(r35)).not.toContain("perimenopausa");
    expect(nivel(r35, "insuficiencia_ovariana")).toBe("vale_conversar");
  });

  it("menstruação forte com cansaço aponta falta de ferro e, aos 42, adenomiose ou mioma", () => {
    const r = avaliar(
      diario({ duracoes: [27, 28, 27], fluxoForte: true, diasMenstruacao: 8, sempre: { cansaco: 2 } }),
      { idade: 42, idadePrimeiraMenstruacao: 12, sintomasPerfil: ["falta_ar"] },
    );
    expect(nivel(r, "deficiencia_ferro")).toBe("vale_conversar");
    expect(nivel(r, "adenomiose_mioma")).toBe("vale_conversar");
  });

  it("tireoide lenta: cansaço, frio, pele seca e ganho de peso", () => {
    const r = avaliar(diario({ duracoes: [28, 28], sempre: { cansaco: 2 } }), {
      ...adulta,
      sintomasPerfil: ["frio", "pele_seca", "ganho_peso"],
    });
    expect(nivel(r, "hipotireoidismo")).toBe("vale_conversar");
    expect(ids(r)).not.toContain("hipertireoidismo");
  });

  it("diário tranquilo não gera hipótese", () => {
    const r = avaliar(diario({ duracoes: [28, 29, 28], menstruacao: { colica: 1 } }), adulta);
    expect(r.hipoteses).toEqual([]);
  });

  it("sinais de alarme passam na frente", () => {
    const r = avaliar([], { ...adulta, alarmes: ["pensamento_se_machucar"] });
    expect(r.alarmes[0].mensagem).toContain("188");
  });

  it("gestação e pós-parto ficam fora do escopo", () => {
    const r = avaliar(diario({ duracoes: [28, 28, 28], pre: { tristeza: 3 } }), { ...adulta, gestanteOuPuerperio: true });
    expect(r.hipoteses).toEqual([]);
    expect(r.avisos[0]).toContain("gestação");
  });

  it("método hormonal desliga a análise de duração do ciclo", () => {
    const r = avaliar(diario({ duracoes: [45, 52, 38] }), { ...adulta, usaHormonio: true, sintomasPerfil: ["acne"] });
    expect(ids(r)).not.toContain("sop");
    expect(r.avisos.join(" ")).toContain("hormonal");
  });

  it("sintomas de humor sem ciclo completo geram aviso para continuar", () => {
    const r = avaliar(diario({ duracoes: [28] }).slice(0, 15).map((x) => ({ ...x, sintomas: { tristeza: 2 } })), adulta);
    expect(r.avisos.join(" ")).toContain("próxima menstruação");
  });
});
