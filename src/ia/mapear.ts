/**
 * Texto livre -> sintomas do catálogo, com o Claude.
 *
 * Segurança:
 * - A resposta é forçada por JSON Schema e os sintomas possíveis são um `enum` com os ids do
 *   catálogo: a IA não consegue inventar sintoma nem doença.
 * - O resultado é só sugestão. A tela mostra cada item com o trecho que o justificou e a pessoa
 *   confirma ou descarta antes de ir para o diário.
 * - As hipóteses nunca passam pela IA: quem decide é o motor de regras.
 */
import type { Alarme, Sintoma } from "../motor/catalogo.ts";

export const MODELO = "claude-opus-5-5";
export const LIMITE_TEXTO = 2000;

export interface Sugestao {
  sintoma: string;
  intensidade: number | null;
  trecho: string;
}

export interface Mapeamento {
  ok: boolean;
  sugestoes: Sugestao[];
  alarmes: string[];
  foraDoCatalogo: string[];
  motivo?: string;
}

/** Interface mínima do cliente: permite usar um cliente falso nos testes. */
export interface ClienteClaude {
  beta: { messages: { create(params: Record<string, unknown>): Promise<RespostaClaude> } };
}
interface RespostaClaude {
  stop_reason: string | null;
  content: { type: string; text?: string }[];
}

export function esquema(sintomas: Sintoma[], alarmes: Alarme[]) {
  return {
    type: "object",
    properties: {
      sugestoes: {
        type: "array",
        items: {
          type: "object",
          properties: {
            sintoma: { type: "string", enum: sintomas.map((s) => s.id) },
            intensidade: { anyOf: [{ type: "integer", enum: [0, 1, 2, 3] }, { type: "null" }] },
            trecho: { type: "string" },
          },
          required: ["sintoma", "intensidade", "trecho"],
          additionalProperties: false,
        },
      },
      alarmes: { type: "array", items: { type: "string", enum: alarmes.map((a) => a.id) } },
      fora_do_catalogo: { type: "array", items: { type: "string" } },
    },
    required: ["sugestoes", "alarmes", "fora_do_catalogo"],
    additionalProperties: false,
  };
}

export function instrucao(sintomas: Sintoma[], alarmes: Alarme[]): string {
  const lista = sintomas.map((s) => `- ${s.id}: ${s.nome} (${s.tecnico}). ${s.explicacao}`).join("\n");
  const listaAlarmes = alarmes.map((a) => `- ${a.id}: ${a.pergunta}`).join("\n");
  return `Você ajuda uma pessoa a registrar sintomas num diário de saúde menstrual.
Leia o relato e associe cada queixa ao sintoma do catálogo que melhor corresponde.

Catálogo de sintomas:
${lista}

Sinais de alarme:
${listaAlarmes}

Regras:
- Use só ids do catálogo. Se uma queixa não corresponder a nenhum, coloque um resumo curto dela em fora_do_catalogo.
- Em "trecho", copie as palavras exatas do relato que justificam a associação.
- intensidade: 1 leve, 2 moderada (atrapalha um pouco), 3 forte (atrapalha muito). Use null se o relato não permitir saber.
- Marque um alarme só se o relato descrever aquela situação.
- Não sugira doenças, diagnósticos nem tratamentos.`;
}

export async function mapearTexto(
  texto: string,
  sintomas: Sintoma[],
  alarmes: Alarme[],
  cliente: ClienteClaude,
): Promise<Mapeamento> {
  const vazio = { sugestoes: [], alarmes: [], foraDoCatalogo: [] };
  const limpo = texto.trim();
  if (!limpo) return { ok: false, ...vazio, motivo: "Escreva como você está se sentindo." };
  if (limpo.length > LIMITE_TEXTO) {
    return { ok: false, ...vazio, motivo: `Texto muito longo (máximo ${LIMITE_TEXTO} caracteres).` };
  }

  let resposta: RespostaClaude;
  try {
    resposta = await cliente.beta.messages.create({
      model: MODELO,
      max_tokens: 4000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium", format: { type: "json_schema", schema: esquema(sintomas, alarmes) } },
      system: instrucao(sintomas, alarmes),
      messages: [{ role: "user", content: limpo }],
    });
  } catch (erro) {
    return { ok: false, ...vazio, motivo: `Não consegui falar com a IA (${(erro as Error).name}).` };
  }

  if (resposta.stop_reason === "refusal") {
    return { ok: false, ...vazio, motivo: "A IA não processou este texto. Marque os sintomas na lista." };
  }
  if (resposta.stop_reason === "max_tokens") {
    return { ok: false, ...vazio, motivo: "A resposta veio incompleta. Tente um texto mais curto." };
  }

  const texto_ = resposta.content.find((b) => b.type === "text")?.text ?? "";
  let dados: { sugestoes: Sugestao[]; alarmes: string[]; fora_do_catalogo: string[] };
  try {
    dados = JSON.parse(texto_);
  } catch {
    return { ok: false, ...vazio, motivo: "A IA respondeu num formato inesperado." };
  }

  // Segunda barreira: descarta qualquer id fora do catálogo e trecho que não está no relato.
  const idsSintoma = new Set(sintomas.map((s) => s.id));
  const idsAlarme = new Set(alarmes.map((a) => a.id));
  const minusculo = limpo.toLowerCase();
  const sugestoes = dados.sugestoes.filter(
    (s) =>
      idsSintoma.has(s.sintoma) &&
      (s.intensidade === null || [0, 1, 2, 3].includes(s.intensidade)) &&
      minusculo.includes(s.trecho.trim().toLowerCase()),
  );
  return {
    ok: true,
    sugestoes,
    alarmes: dados.alarmes.filter((a) => idsAlarme.has(a)),
    foraDoCatalogo: dados.fora_do_catalogo.slice(0, 10),
  };
}
