import { SINTOMAS } from "./catalogo.ts";
import { encontrarCiclos, type Registro } from "./ciclos.ts";

/**
 * Sintoma novo: apareceu moderado ou forte (2 ou 3) no ciclo atual ou no último completo, e nunca
 * tinha sido anotado (nem leve) nos ciclos anteriores. Sintoma que muda de padrão é motivo de
 * consulta por si só: uma dor na relação ou um sangramento fora de hora que surgem do nada não são
 * "a TPM de sempre". Só conta com pelo menos 2 ciclos anteriores anotados, para ter com o que comparar.
 */
export interface SintomaNovo {
  id: string;
  nome: string;
  desde: string; // primeiro dia em que apareceu
}

export function sintomasNovos(registros: Registro[]): SintomaNovo[] {
  const ciclos = encontrarCiclos(registros);
  if (ciclos.length < 3) return [];
  const corte = ciclos[ciclos.length - 2].inicio; // último completo + atual
  const antigos = registros.filter((r) => r.data < corte && r.data >= ciclos[0].inicio);
  const ciclosAntigos = new Set(
    antigos.map((r) => ciclos.filter((c) => c.inicio <= r.data).length),
  );
  if (ciclosAntigos.size < 2) return [];
  const jaVistos = new Set(antigos.flatMap((r) => Object.entries(r.sintomas).filter(([, v]) => v >= 1).map(([k]) => k)));
  const recentes = registros.filter((r) => r.data >= corte).sort((a, b) => a.data.localeCompare(b.data));
  const novos = new Map<string, string>();
  for (const r of recentes)
    for (const [id, v] of Object.entries(r.sintomas))
      if (v >= 2 && !jaVistos.has(id) && !novos.has(id)) novos.set(id, r.data);
  const nome = (id: string) => SINTOMAS.find((s) => s.id === id)?.nome ?? id;
  return [...novos].map(([id, desde]) => ({ id, nome: nome(id), desde }));
}

export function fraseNovos(n: SintomaNovo[]): string | null {
  if (!n.length) return null;
  const itens = n.map((s) => `${s.nome.toLowerCase()} (desde ${s.desde.slice(8, 10)}/${s.desde.slice(5, 7)})`);
  return `Apareceu nos últimos dois ciclos e não tinha aparecido antes: ${itens.join("; ")}. Sintoma novo merece ser contado na consulta, mesmo que pareça pequeno.`;
}
