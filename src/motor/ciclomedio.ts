import { encontrarCiclos, somarDias, type Registro } from "./ciclos.ts";

/**
 * O ciclo médio: cada sintoma alinhado pelo 1º dia da menstruação e tirada a média dia a dia, como a
 * média por evento da eletrofisiologia (alinhar várias respostas no mesmo gatilho faz o padrão
 * aparecer e o ruído sumir). O mapa por data mistura ciclos de tamanhos diferentes; aqui a semana
 * antes de cada ciclo cai sempre nas mesmas colunas, que é como o diário do DSM-5 lê o TDPM.
 * Um dia só ganha média quando tem registro em pelo menos 2 ciclos.
 */
export const DIAS_ANTES = 7;
export const DIAS_DEPOIS = 7;
export const MIN_CICLOS = 2;

export interface LinhaCicloMedio {
  sintoma: string;
  /** Do dia -7 ao dia +7 (0 é o 1º dia da menstruação). null quando faltam ciclos naquele dia. */
  medias: (number | null)[];
}

export function deslocamentos(): number[] {
  return Array.from({ length: DIAS_ANTES + DIAS_DEPOIS + 1 }, (_, i) => i - DIAS_ANTES);
}

export function cicloMedio(registros: Registro[], sintoma: string): LinhaCicloMedio {
  const porData = new Map(registros.map((r) => [r.data, r]));
  const inicios = encontrarCiclos(registros).map((c) => c.inicio);
  const medias = deslocamentos().map((d) => {
    const valores: number[] = [];
    for (let i = 0; i < inicios.length; i++) {
      // a semana antes do 1º ciclo registrado não pertence a um ciclo conhecido
      if (d < 0 && i === 0) continue;
      const data = somarDias(inicios[i], d);
      // não invade o ciclo seguinte
      if (d >= 0 && inicios[i + 1] && data >= inicios[i + 1]) continue;
      const reg = porData.get(data);
      if (reg) valores.push(reg.sintomas[sintoma] ?? 0);
    }
    if (valores.length < MIN_CICLOS) return null;
    return Math.round((valores.reduce((a, b) => a + b, 0) / valores.length) * 10) / 10;
  });
  return { sintoma, medias };
}

/** Rótulo da coluna: "-3", "1º dia", "+2". */
export function rotuloDia(d: number): string {
  return d === 0 ? "1º dia" : d > 0 ? `+${d}` : String(d);
}
