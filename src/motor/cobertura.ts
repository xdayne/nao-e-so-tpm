import { diasEntre, encontrarCiclos, somarDias, type Registro } from "./ciclos.ts";

/**
 * O diário está completo onde importa? As hipóteses comparam a semana antes da menstruação com a
 * semana depois dela (dias 4 a 10), e cada semana só conta com pelo menos 4 dias anotados. Este
 * resumo diz quantas dessas semanas estão valendo e quantos dias dos últimos 90 foram anotados,
 * para a pessoa (e o médico) saberem quanto confiar no resultado.
 */
export interface Cobertura {
  diasAnotados: number; // nos últimos 90 dias (ou desde o 1º registro, se for menos)
  diasPossiveis: number;
  semanasValendo: number; // semanas antes/depois com 4+ dias anotados, nos ciclos completos
  semanasTotal: number;
}

const MIN_DIAS = 4;

export function cobertura(registros: Registro[], hoje: string): Cobertura {
  const datas = new Set(registros.map((r) => r.data));
  const primeiro = [...datas].sort()[0];
  const inicio90 = somarDias(hoje, -89);
  const de = primeiro && primeiro > inicio90 ? primeiro : inicio90;
  const diasPossiveis = primeiro ? diasEntre(de, hoje) + 1 : 0;
  let diasAnotados = 0;
  for (let i = 0; i < diasPossiveis; i++) if (datas.has(somarDias(de, i))) diasAnotados++;

  const anotados = (ini: string) => Array.from({ length: 7 }, (_, i) => somarDias(ini, i)).filter((d) => datas.has(d)).length;
  const ciclos = encontrarCiclos(registros);
  let semanasValendo = 0;
  let semanasTotal = 0;
  for (let i = 1; i < ciclos.length; i++) {
    semanasTotal += 2;
    if (anotados(somarDias(ciclos[i].inicio, -7)) >= MIN_DIAS) semanasValendo++;
    if (anotados(somarDias(ciclos[i - 1].inicio, 3)) >= MIN_DIAS) semanasValendo++;
  }
  return { diasAnotados, diasPossiveis, semanasValendo, semanasTotal };
}

export function fraseCobertura(c: Cobertura): string {
  if (!c.diasPossiveis) return "Nenhum dia anotado ainda.";
  const pct = Math.round((100 * c.diasAnotados) / c.diasPossiveis);
  const partes = [`${c.diasAnotados} de ${c.diasPossiveis} dias anotados (${pct}%).`];
  if (c.semanasTotal) {
    partes.push(`Semanas antes e depois da menstruação com dados suficientes: ${c.semanasValendo} de ${c.semanasTotal}.`);
    if (c.semanasValendo < c.semanasTotal) partes.push("Anotar a semana antes da menstruação, mesmo sem sintoma, deixa o resultado mais confiável.");
  } else {
    partes.push("Ainda não há um ciclo completo: as comparações começam no segundo ciclo.");
  }
  return partes.join(" ");
}

/** Quantos dias seguidos, terminando em `data`, têm anotação. Serve para confirmar o salvamento. */
export function diasSeguidos(registros: { data: string }[], data: string): number {
  const datas = new Set(registros.map((r) => r.data));
  let n = 0;
  for (let d = data; datas.has(d); d = new Date(Date.parse(d) - 86_400_000).toISOString().slice(0, 10)) n++;
  return n;
}

/** "Dia 29/12 salvo." e, a partir de 3 dias seguidos, a sequência. */
export function fraseSalvo(registros: { data: string }[], data: string): string {
  const [, m, d] = data.split("-");
  const n = diasSeguidos(registros, data);
  return `Dia ${d}/${m} salvo.` + (n >= 3 ? ` São ${n} dias seguidos anotados.` : "");
}
