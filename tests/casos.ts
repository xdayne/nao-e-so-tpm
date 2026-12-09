// Gerador de diários simulados para os casos de teste (vinhetas escritas a partir das diretrizes).
import { somarDias, type Registro } from "../src/motor/ciclos.ts";

export interface Roteiro {
  duracoes: number[]; // duração de cada ciclo; gera também os 3 primeiros dias do ciclo seguinte
  diasMenstruacao?: number;
  fluxoForte?: boolean;
  pre?: Record<string, number>; // 7 dias antes da menstruação
  menstruacao?: Record<string, number>;
  sempre?: Record<string, number>;
  diasExtras?: Record<number, Record<string, number>>; // dia do ciclo -> sintomas
}

export function diario(r: Roteiro, inicio = "2026-01-05"): Registro[] {
  const regs: Registro[] = [];
  let dataCiclo = inicio;
  const ciclos = [...r.duracoes, 3];
  ciclos.forEach((dur, idx) => {
    const ultimo = idx === ciclos.length - 1;
    for (let d = 0; d < dur; d++) {
      const sint: Record<string, number> = { ...(r.sempre ?? {}) };
      const menstr = d < (r.diasMenstruacao ?? 5);
      let fluxo = 0;
      if (menstr) {
        fluxo = r.fluxoForte ? (d < 3 ? 4 : 3) : d === 0 ? 3 : 2;
        Object.assign(sint, r.menstruacao ?? {});
      }
      if (!ultimo && d >= dur - 7) {
        for (const [k, v] of Object.entries(r.pre ?? {})) sint[k] = Math.max(sint[k] ?? 0, v);
      }
      Object.assign(sint, r.diasExtras?.[d] ?? {});
      regs.push({ data: somarDias(dataCiclo, d), fluxo, sintomas: sint });
    }
    dataCiclo = somarDias(dataCiclo, dur);
  });
  return regs;
}
