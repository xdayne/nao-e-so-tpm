import { SINTOMAS } from "./catalogo.ts";
import { encontrarCiclos, type Registro } from "./ciclos.ts";

/**
 * "Há quanto tempo?" é uma das primeiras perguntas da consulta, e a resposta costuma ser um chute.
 * Aqui contamos, para cada sintoma, quantos ciclos seguidos (até o mais recente) ele chegou a
 * moderado ou forte (2 ou 3), e desde quando. O ciclo em andamento só entra se o sintoma já
 * apareceu nele, para não zerar a conta no começo do ciclo. Só mostra a partir de 3 ciclos
 * seguidos: é o que separa um mês ruim de um padrão (a endometriose, por exemplo, leva em média
 * anos para ser diagnosticada, muitas vezes porque a dor "sempre foi assim").
 */
export interface SintomaPersistente {
  id: string;
  nome: string;
  ciclos: number;
  desde: string; // início do primeiro ciclo da sequência
}

export const MINIMO_CICLOS = 3;

export function sintomasPersistentes(registros: Registro[]): SintomaPersistente[] {
  const ciclos = encontrarCiclos(registros);
  if (ciclos.length < MINIMO_CICLOS) return [];
  const fortes = ciclos.map((c, i) => {
    const fim = ciclos[i + 1]?.inicio ?? "9999-12-31";
    const s = new Set<string>();
    for (const r of registros)
      if (r.data >= c.inicio && r.data < fim)
        for (const [id, v] of Object.entries(r.sintomas)) if (v >= 2) s.add(id);
    return s;
  });
  const ids = new Set(fortes.flatMap((s) => [...s]));
  const nome = (id: string) => SINTOMAS.find((s) => s.id === id)?.nome ?? id;
  const res: SintomaPersistente[] = [];
  for (const id of ids) {
    let i = fortes.length - 1;
    if (!fortes[i].has(id)) i--; // ciclo em andamento ainda sem o sintoma
    let n = 0;
    while (i - n >= 0 && fortes[i - n].has(id)) n++;
    if (n >= MINIMO_CICLOS) res.push({ id, nome: nome(id), ciclos: n, desde: ciclos[i - n + 1].inicio });
  }
  return res.sort((a, b) => b.ciclos - a.ciclos || a.nome.localeCompare(b.nome)).slice(0, 5);
}

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

export function mesAno(data: string): string {
  return `${MESES[Number(data.slice(5, 7)) - 1]} de ${data.slice(0, 4)}`;
}

export function frasePersistentes(p: SintomaPersistente[]): string | null {
  if (!p.length) return null;
  const itens = p.map((s) => `${s.nome.toLowerCase()} em ${s.ciclos} ciclos seguidos, desde ${mesAno(s.desde)}`);
  return `Moderado ou forte em todos os ciclos recentes: ${itens.join("; ")}.`;
}
