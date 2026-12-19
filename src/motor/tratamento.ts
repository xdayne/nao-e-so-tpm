/**
 * Antes e depois do tratamento: compara a média de cada sintoma nos dias registrados antes
 * da data em que o tratamento começou com a média nos dias depois.
 *
 * Usa até 90 dias de cada lado, para que um diário antigo não dilua a comparação.
 * Não diz se o remédio funciona: mostra o que a própria pessoa anotou, para levar ao médico.
 */
import { sintomaPorId } from "./catalogo.ts";
import { diasEntre, type Registro } from "./ciclos.ts";

export const JANELA_DIAS = 90;
export const MINIMO_DIAS = 7;
/** Diferença mínima na média (escala de 0 a 3) para dizer que mudou. */
export const DIFERENCA_RELEVANTE = 0.5;

export type Direcao = "melhorou" | "piorou" | "parecido";

export interface ComparacaoSintoma {
  id: string;
  nome: string;
  antes: number;
  depois: number;
  direcao: Direcao;
}

export interface Comparacao {
  inicio: string;
  diasAntes: number;
  diasDepois: number;
  sintomas: ComparacaoSintoma[];
}

const umaCasa = (n: number) => Math.round(n * 10) / 10;
const virgula = (n: number) => n.toFixed(1).replace(".", ",");

export function compararTratamento(registros: Registro[], inicio: string): Comparacao | null {
  const antes = registros.filter((r) => r.data < inicio && diasEntre(r.data, inicio) <= JANELA_DIAS);
  const depois = registros.filter((r) => r.data >= inicio && diasEntre(inicio, r.data) < JANELA_DIAS);
  if (antes.length < MINIMO_DIAS || depois.length < MINIMO_DIAS) return null;

  const ids = new Set<string>();
  for (const r of [...antes, ...depois]) {
    for (const [id, v] of Object.entries(r.sintomas)) if (v > 0 && sintomaPorId.has(id)) ids.add(id);
  }
  const media = (lista: Registro[], id: string) => lista.reduce((s, r) => s + (r.sintomas[id] ?? 0), 0) / lista.length;

  const sintomas = [...ids].map((id) => {
    const a = media(antes, id);
    const d = media(depois, id);
    const direcao: Direcao = a - d >= DIFERENCA_RELEVANTE ? "melhorou" : d - a >= DIFERENCA_RELEVANTE ? "piorou" : "parecido";
    return { id, nome: sintomaPorId.get(id)!.nome, antes: umaCasa(a), depois: umaCasa(d), direcao };
  });
  sintomas.sort((x, y) => Math.abs(y.antes - y.depois) - Math.abs(x.antes - x.depois) || x.nome.localeCompare(y.nome));
  return { inicio, diasAntes: antes.length, diasDepois: depois.length, sintomas };
}

const PALAVRA: Record<Direcao, string> = { melhorou: "melhorou", piorou: "piorou", parecido: "parecido" };

/** Linhas para o texto que vai à consulta. */
export function linhasTratamento(c: Comparacao, nome = ""): string[] {
  const dd = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
  const l = [
    `ANTES E DEPOIS DO TRATAMENTO${nome ? ` (${nome})` : ""}, iniciado em ${dd(c.inicio)}`,
    `Média de 0 (nada) a 3 (forte). ${c.diasAntes} dia(s) registrados antes e ${c.diasDepois} depois.`,
  ];
  for (const s of c.sintomas) l.push(`- ${s.nome}: ${virgula(s.antes)} antes, ${virgula(s.depois)} depois (${PALAVRA[s.direcao]})`);
  return l;
}
