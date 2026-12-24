import { SINTOMAS } from "./catalogo.ts";
import { padraoPorFase, type Registro } from "./ciclos.ts";

/**
 * Os sintomas que mais pioram na semana antes da menstruação, comparada com a semana depois dela
 * (a mesma comparação pré e pós-menstrual que o diário prospectivo do DSM-5 usa para o TDPM).
 * Entra quem foi avaliado em pelo menos 2 ciclos, tem média de pelo menos 1 (leve) antes e piora
 * pelo menos meio ponto. Serve para a consulta curta: o que mais muda, com números.
 */
export interface Destaque {
  id: string;
  nome: string;
  antes: number; // média de 0 a 3 na semana antes
  depois: number; // média de 0 a 3 na semana depois
}

const umaCasa = (x: number) => Math.round(x * 10) / 10;

export function maisPioramAntes(registros: Registro[], quantos = 3): Destaque[] {
  const usados = new Set(registros.flatMap((r) => Object.keys(r.sintomas)));
  return SINTOMAS.filter((s) => s.tipo === "diario" && usados.has(s.id))
    .map((s) => ({ s, p: padraoPorFase(registros, s.id) }))
    .filter(({ p }) => p.ciclosAvaliados >= 2 && p.pre >= 1 && p.pre - p.pos >= 0.5)
    .sort((a, b) => b.p.pre - b.p.pos - (a.p.pre - a.p.pos))
    .slice(0, quantos)
    .map(({ s, p }) => ({ id: s.id, nome: s.nome, antes: umaCasa(p.pre), depois: umaCasa(p.pos) }));
}

const num = (x: number) => String(x).replace(".", ",");

export function fraseDestaque(d: Destaque): string {
  return `${d.nome}: ${num(d.antes)} na semana antes e ${num(d.depois)} na semana depois (de 0 a 3).`;
}
