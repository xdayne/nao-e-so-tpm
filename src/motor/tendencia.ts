import { encontrarCiclos, somarDias, type Registro } from "./ciclos.ts";

/**
 * Piorando ou melhorando? Compara a média dos sintomas na semana antes da menstruação dos 3 ciclos
 * completos mais recentes com a dos 3 anteriores. Quem convive com TPM forte costuma sentir que
 * "está pior este ano", mas chega à consulta sem como mostrar. Uma diferença de meio ponto na
 * escala 0-3 é a mesma folga usada na comparação de antes e depois do tratamento. Só conta ciclo
 * com pelo menos 4 dias anotados na semana antes, para não comparar semanas vazias.
 */
export interface Tendencia {
  antes: number;
  agora: number;
  direcao: "piorando" | "melhorando" | "estavel";
}

export const FOLGA = 0.5;

function mediaPre(registros: Registro[], inicioProximo: string): number | null {
  const ini = somarDias(inicioProximo, -7);
  const dias = registros.filter((r) => r.data >= ini && r.data < inicioProximo);
  if (dias.length < 4) return null;
  const notas = dias.map((r) => {
    const v = Object.values(r.sintomas);
    return v.length ? Math.max(...v) : 0;
  });
  return notas.reduce((a, b) => a + b, 0) / notas.length;
}

export function tendencia(registros: Registro[]): Tendencia | null {
  const ciclos = encontrarCiclos(registros);
  const medias: number[] = [];
  for (let i = 1; i < ciclos.length; i++) {
    const m = mediaPre(registros, ciclos[i].inicio);
    if (m !== null) medias.push(m);
  }
  if (medias.length < 6) return null;
  const media = (xs: number[]) => Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10;
  const antes = media(medias.slice(-6, -3));
  const agora = media(medias.slice(-3));
  const d = agora - antes;
  return { antes, agora, direcao: d >= FOLGA ? "piorando" : d <= -FOLGA ? "melhorando" : "estavel" };
}

const fmt = (n: number) => n.toFixed(1).replace(".", ",");

export function fraseTendencia(t: Tendencia | null): string | null {
  if (!t) return null;
  const base = `Na semana antes da menstruação, a nota do sintoma mais forte do dia foi em média ${fmt(t.agora)} (de 0 a 3) nos 3 últimos ciclos, contra ${fmt(t.antes)} nos 3 anteriores`;
  if (t.direcao === "piorando") return `${base}: os sintomas estão piorando. Vale contar isso na consulta.`;
  if (t.direcao === "melhorando") return `${base}: os sintomas estão melhorando.`;
  return `${base}: sem mudança importante.`;
}
