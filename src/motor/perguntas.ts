/**
 * Perguntas para levar à consulta. A consulta é curta e a pessoa esquece o que queria perguntar.
 * Sugestões vêm das hipóteses (os próximos passos de cada quadro do catálogo), mais as perguntas
 * que a própria pessoa escrever.
 */
import type { Avaliacao } from "./avaliar.ts";

export const POR_QUADRO: Record<string, string[]> = {
  tdpm: ["Isso pode ser transtorno disfórico pré-menstrual (TDPM)? Quais tratamentos existem, com e sem remédio?"],
  piora_pre_menstrual: ["Pode ser depressão ou ansiedade que piora antes da menstruação? Dá para aplicar o PHQ-9 e o GAD-7?"],
  endometriose: [
    "Essa cólica pode ser endometriose?",
    "Vale fazer ultrassom transvaginal com preparo intestinal ou ressonância com quem tem experiência em endometriose?",
  ],
  adenomiose_mioma: ["Esse sangramento pode ser mioma ou adenomiose? Vale fazer ultrassom transvaginal?"],
  sop: ["Pode ser síndrome dos ovários policísticos? Vale dosar testosterona e ver glicose e colesterol?"],
  hipotireoidismo: ["Vale dosar o TSH para ver a tireoide?"],
  hipertireoidismo: ["Vale dosar o TSH para ver a tireoide?"],
  deficiencia_ferro: ["Vale fazer hemograma e ferritina? O ferro pode estar baixo antes da anemia aparecer."],
  perimenopausa: ["Isso pode ser o começo da menopausa? Quais as opções de tratamento, com e sem hormônio?"],
  insuficiencia_ovariana: ["Pode ser insuficiência ovariana precoce? Que exames confirmam e como proteger ossos e coração?"],
};

export const GERAIS = [
  "O que mais pode explicar esses sintomas, além de TPM?",
  "Se eu começar um tratamento, em quanto tempo devo melhorar e quando volto?",
];

export const MAX_SUGERIDAS = 6;

export function perguntasSugeridas(av: Avaliacao): string[] {
  const lista = av.hipoteses.flatMap((h) => POR_QUADRO[h.quadro.id] ?? []);
  return [...new Set([...lista, ...GERAIS])].slice(0, MAX_SUGERIDAS);
}

/** Perguntas da pessoa: uma por linha, sem linhas vazias nem repetidas, no máximo 10. */
export function perguntasProprias(texto: string): string[] {
  const linhas = texto.split(/\r?\n/).map((l) => l.trim().replace(/^[-•*]\s*/, "")).filter(Boolean);
  return [...new Set(linhas)].slice(0, 10).map((l) => l.slice(0, 200));
}
