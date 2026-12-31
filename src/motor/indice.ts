/**
 * O resumo para a consulta ficou longo (até 15 partes). No celular, achar "Remédio para dor" no
 * meio é rolar muito. O índice lê os títulos com id já montados no HTML e vira uma lista de atalhos.
 */
export interface ItemIndice {
  id: string;
  titulo: string;
}

export function indice(html: string): ItemIndice[] {
  const itens: ItemIndice[] = [];
  for (const m of html.matchAll(/<h2 id="([\w-]+)">([^<]+)<\/h2>/g)) itens.push({ id: m[1], titulo: m[2].trim() });
  return itens;
}

export function navIndice(itens: ItemIndice[], minimo = 4): string {
  if (itens.length < minimo) return "";
  return `<nav class="indice" aria-label="Partes do resumo"><details><summary>Ir direto para uma parte do resumo</summary><ul>${itens
    .map((i) => `<li><a href="#${i.id}" data-rolar="${i.id}">${i.titulo}</a></li>`)
    .join("")}</ul></details></nav>`;
}
