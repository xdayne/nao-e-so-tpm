import sintomasJson from "../../catalogo/sintomas.json";
import quadrosJson from "../../catalogo/quadros.json";
import alarmesJson from "../../catalogo/alarmes.json";

export type Grupo = "humor" | "energia" | "dor" | "sangramento" | "corpo";
export type TipoSintoma = "diario" | "perfil" | "derivado";

export interface Sintoma {
  id: string;
  nome: string;
  tecnico: string;
  hpo: string;
  ciap: string | null;
  grupo: Grupo;
  tipo: TipoSintoma;
  explicacao: string;
}

export interface Sinal {
  sintoma: string;
  peso: number;
  essencial?: boolean;
}

export type Padrao = "luteo" | "continuo_com_piora" | "qualquer";

export interface Fonte {
  titulo: string;
  url: string | null;
}

export interface Quadro {
  id: string;
  nome: string;
  nome_simples: string;
  cid11: { codigo: string; conferido: boolean } | null;
  ciap: string | null;
  resumo: string;
  por_que_confunde: string;
  padrao: Padrao;
  sinais: Sinal[];
  faixa_etaria: { min: number; max: number };
  exige_grupos_adolescente?: string[][];
  modificadores: { se: string; fator: number }[];
  instrumentos: string[];
  proximos_passos: string[];
  onde: string;
  prevalencia: { texto: string; fonte: string } | null;
  fontes: Fonte[];
}

export interface Alarme {
  id: string;
  pergunta: string;
  mensagem: string;
  urgencia: "agora" | "hoje" | "dias";
  hpo?: string;
  ciap?: string;
}

export const SINTOMAS = sintomasJson as Sintoma[];
export const QUADROS = quadrosJson as Quadro[];
export const ALARMES = alarmesJson as Alarme[];

export const sintomaPorId = new Map(SINTOMAS.map((s) => [s.id, s]));
export const quadroPorId = new Map(QUADROS.map((q) => [q.id, q]));

export const NOMES_GRUPO: Record<Grupo, string> = {
  humor: "Humor e cabeça",
  energia: "Energia, sono e calor",
  dor: "Dor e desconforto",
  sangramento: "Menstruação e sangramento",
  corpo: "Corpo, pele e cabelo",
};
