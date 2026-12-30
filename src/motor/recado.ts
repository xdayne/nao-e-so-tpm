import type { Previsao } from "./ciclos.ts";
import type { Destaque } from "./destaques.ts";

/**
 * Recado para quem mora junto: a semana antes da menstruação prevista e o que costuma piorar nela,
 * tirados do próprio diário. Conversar antes, num dia bom, costuma funcionar melhor do que explicar
 * no meio da crise. Nada sai do celular sozinho: a pessoa decide se manda e para quem.
 */
const ddmm = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;


export function recadoFamilia(prev: Previsao | null, destaques: Destaque[]): string | null {
  if (!prev || !destaques.length) return null;
  const nomes = destaques.map((d) => d.nome.toLowerCase());
  return (
    `Um aviso com carinho: de ${ddmm(prev.semanaAntes[0])} a ${ddmm(prev.semanaAntes[1])} deve ser a minha semana antes da menstruação. ` +
    `Nesses dias costumo ter mais: ${nomes.join("; ")}. Se eu estiver diferente, não é com você. ` +
    "O que ajuda: paciência, uma mão com a casa e me deixar descansar quando eu pedir."
  );
}

export function linkWhatsApp(texto: string): string {
  return `https://wa.me/?text=${encodeURIComponent(texto)}`;
}
