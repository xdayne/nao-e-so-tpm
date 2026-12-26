import { encontrarCiclos, somarDias, type Registro } from "./ciclos.ts";

/**
 * Dias em que os sintomas atrapalharam a vida (faltar, parar ou deixar de fazer algo no trabalho, no
 * estudo, em casa ou com a família). O DSM-5 só fala em TDPM quando os sintomas causam sofrimento ou
 * prejuízo claro; para a endometriose, faltar por causa da dor é um dos sinais que pedem investigação.
 * Conta os dias marcados nos últimos 3 ciclos completos e quantos caíram na semana antes da menstruação.
 */
export interface Interferencia {
  ciclos: number;
  dias: number;
  naSemanaAntes: number;
  naMenstruacao: number; // primeiros 5 dias do ciclo
}

export function interferencia(registros: Registro[]): Interferencia | null {
  const ciclos = encontrarCiclos(registros).filter((c) => c.duracao !== null).slice(-3);
  if (!ciclos.length) return null;
  const de = ciclos[0].inicio;
  const ate = somarDias(ciclos[ciclos.length - 1].inicio, ciclos[ciclos.length - 1].duracao! - 1);
  const inicios = encontrarCiclos(registros).map((c) => c.inicio);
  const marcados = registros.filter((r) => r.atrapalhou && r.data >= de && r.data <= ate).map((r) => r.data);
  const naSemanaAntes = marcados.filter((d) => inicios.some((i) => d >= somarDias(i, -7) && d < i)).length;
  const naMenstruacao = marcados.filter((d) => inicios.some((i) => d >= i && d < somarDias(i, 5))).length;
  return { ciclos: ciclos.length, dias: marcados.length, naSemanaAntes, naMenstruacao };
}

export function fraseInterferencia(i: Interferencia): string | null {
  if (!i.dias) return null;
  const partes = [`Os sintomas atrapalharam trabalho, estudo, casa ou família em ${i.dias} dia(s) nos últimos ${i.ciclos} ciclo(s).`];
  if (i.naSemanaAntes) partes.push(`${i.naSemanaAntes} na semana antes da menstruação.`);
  if (i.naMenstruacao) partes.push(`${i.naMenstruacao} nos primeiros dias da menstruação.`);
  return partes.join(" ");
}
