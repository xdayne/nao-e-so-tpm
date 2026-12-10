import { SINTOMAS, type Grupo } from "./catalogo.ts";

/** Linhas da folha de papel: os mesmos sintomas do diário do app, na mesma ordem de grupo. */
export const ORDEM_GRUPOS: Grupo[] = ["sangramento", "dor", "humor", "energia", "corpo"];

export interface LinhaFolha {
  id: string;
  nome: string;
  grupo: Grupo;
}

export function linhasFolha(): LinhaFolha[] {
  return SINTOMAS.filter((s) => s.tipo === "diario")
    .map(({ id, nome, grupo }) => ({ id, nome, grupo }))
    .sort((a, b) => ORDEM_GRUPOS.indexOf(a.grupo) - ORDEM_GRUPOS.indexOf(b.grupo));
}

/** Legenda usada no papel e no app, para a transcrição depois ser direta. */
export const LEGENDA_FLUXO = "Menstruação: 0 nada · 1 escape · 2 leve · 3 moderado · 4 intenso";
export const LEGENDA_SINTOMA = "Sintomas: 0 nada · 1 leve · 2 moderado · 3 forte";
