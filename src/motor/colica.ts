import { encontrarCiclos, somarDias, type Registro } from "./ciclos.ts";

/**
 * Cólica que não passa com remédio: dias em que a cólica ficou moderada ou forte (2 ou 3) mesmo
 * com comprimido para dor anotado no mesmo dia. Dor menstrual que não melhora com analgésico comum
 * é um dos sinais que a ESHRE (2022) lista para pensar em endometriose. Conta nos últimos 3 ciclos
 * completos; vale conversar quando aparece em 2 dias ou mais de pelo menos 2 ciclos.
 */
export interface ColicaResistente {
  ciclos: number;
  ciclosComDor: number;
  dias: number;
}

export function colicaResistente(registros: Registro[]): ColicaResistente | null {
  const ciclos = encontrarCiclos(registros).filter((c) => c.duracao !== null).slice(-3);
  if (!ciclos.length) return null;
  let dias = 0;
  let ciclosComDor = 0;
  for (const c of ciclos) {
    const fim = somarDias(c.inicio, c.duracao!);
    const n = registros.filter(
      (r) => r.data >= c.inicio && r.data < fim && (r.sintomas.colica ?? 0) >= 2 && (r.analgesicos ?? 0) > 0,
    ).length;
    dias += n;
    if (n >= 2) ciclosComDor++;
  }
  return { ciclos: ciclos.length, ciclosComDor, dias };
}

export function fraseColica(c: ColicaResistente | null): string | null {
  if (!c || c.ciclosComDor < 2) return null;
  return (
    `Em ${c.ciclosComDor} de ${c.ciclos} ciclo(s), a cólica ficou moderada ou forte mesmo nos dias com remédio para dor ` +
    `(${c.dias} dia(s) ao todo). Dor que não melhora com analgésico comum é um dos sinais para investigar endometriose (ESHRE, 2022).`
  );
}
