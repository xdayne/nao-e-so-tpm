import { encontrarCiclos, somarDias, type Registro } from "./ciclos.ts";

/**
 * Dor de cabeça ligada à menstruação, pelo critério da Classificação Internacional das Cefaleias (ICHD-3,
 * apêndice A1.1): crises no dia 1 ± 2 da menstruação (do 2º dia antes ao 3º dia) em pelo menos 2 de 3 ciclos.
 * - "menstrual": só nessa janela (o padrão da enxaqueca menstrual pura);
 * - "relacionada": nessa janela e também em outros dias (enxaqueca relacionada à menstruação);
 * - "nao": a dor não se concentra na janela;
 * - "sem_dados": menos de 3 ciclos com a janela toda anotada.
 * Não diagnostica enxaqueca: mostra o padrão para a pessoa levar ao médico.
 */
export type PadraoCefaleia = "menstrual" | "relacionada" | "nao" | "sem_dados";

export interface ResultadoCefaleia {
  padrao: PadraoCefaleia;
  ciclosAvaliados: number; // até 3, os mais recentes com a janela toda anotada
  ciclosComDor: number;
  diasForaDaJanela: number; // dias com dor moderada ou forte fora das janelas, no mesmo período
}

export const JANELA = [-2, -1, 0, 1, 2]; // dias -2, -1, 1, 2 e 3 (não existe dia 0)
const COM_DOR = 2; // moderada ou forte

export function cefaleiaMenstrual(registros: Registro[]): ResultadoCefaleia {
  const porData = new Map(registros.map((r) => [r.data, r]));
  const dor = (d: string) => (porData.get(d)?.sintomas.dor_cabeca ?? 0) >= COM_DOR;
  const janelas = encontrarCiclos(registros)
    .map((c) => JANELA.map((n) => somarDias(c.inicio, n)))
    .filter((dias) => dias.every((d) => porData.has(d)))
    .slice(-3);
  if (janelas.length < 3) {
    return { padrao: "sem_dados", ciclosAvaliados: janelas.length, ciclosComDor: 0, diasForaDaJanela: 0 };
  }
  const ciclosComDor = janelas.filter((dias) => dias.some(dor)).length;
  const naJanela = new Set(janelas.flat());
  const de = janelas[0][0];
  const ate = janelas[2][JANELA.length - 1];
  const diasForaDaJanela = registros.filter(
    (r) => r.data >= de && r.data <= ate && !naJanela.has(r.data) && dor(r.data),
  ).length;
  const padrao: PadraoCefaleia = ciclosComDor < 2 ? "nao" : diasForaDaJanela === 0 ? "menstrual" : "relacionada";
  return { padrao, ciclosAvaliados: 3, ciclosComDor, diasForaDaJanela };
}

const AURA =
  "Se a dor vem com aura (luzes piscando, ponto cego ou formigamento antes da dor) e você usa pílula com " +
  "estrogênio, conte ao médico logo: isso muda a escolha do método.";

/** Frase para o resumo da consulta, ou null quando não há padrão para mostrar. */
export function fraseCefaleia(r: ResultadoCefaleia): string | null {
  if (r.padrao === "menstrual") {
    return (
      `Dor de cabeça moderada ou forte perto da menstruação (do 2º dia antes ao 3º dia) em ${r.ciclosComDor} de 3 ciclos, ` +
      "e em nenhum outro dia. É o padrão que a classificação internacional (ICHD-3) usa para enxaqueca menstrual, " +
      "que tem tratamento próprio, inclusive preventivo nesses dias. " + AURA
    );
  }
  if (r.padrao === "relacionada") {
    return (
      `Dor de cabeça moderada ou forte perto da menstruação em ${r.ciclosComDor} de 3 ciclos, e também em ` +
      `${r.diasForaDaJanela} dia(s) fora dela. É o padrão que a ICHD-3 chama de enxaqueca relacionada à menstruação. ` +
      AURA
    );
  }
  return null;
}
