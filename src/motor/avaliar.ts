/**
 * Motor de hipóteses. Regras fixas e auditáveis: cada número aqui está explicado no README
 * e cada quadro aponta a fonte no catálogo. Não usa IA e não calcula probabilidade.
 */
import { ALARMES, QUADROS, sintomaPorId, type Alarme, type Quadro } from "./catalogo.ts";
import {
  classificarPadrao,
  encontrarCiclos,
  LIMITE_PBAC,
  padraoPorFase,
  type Ciclo,
  type ClassePadrao,
  type Registro,
} from "./ciclos.ts";

export type RelatoCiclo = "regular" | "irregular" | "longos" | "sem_90_dias" | "nao_sei";

export interface Perfil {
  idade: number;
  idadePrimeiraMenstruacao?: number;
  usaHormonio?: boolean; // pílula, DIU hormonal, implante, injeção
  gestanteOuPuerperio?: boolean;
  semMenstruar12Meses?: boolean;
  relatoCiclo?: RelatoCiclo;
  relatoFluxoIntenso?: boolean;
  sintomasPerfil?: string[]; // ids de sintomas do tipo "perfil"
  alarmes?: string[]; // ids de alarmes respondidos com sim
  tratamento?: { inicio: string; nome?: string }; // para comparar antes e depois
  perguntas?: string[]; // perguntas da própria pessoa para a consulta
  rastreio?: import("./rastreio.ts").DadosRastreio; // datas do último preventivo e mamografia
}

export type Nivel = "vale_conversar" | "fique_de_olho";

export interface Hipotese {
  quadro: Quadro;
  nivel: Nivel;
  pontuacao: number; // 0 a 1, interna; a tela não mostra
  sinais: { sintoma: string; presenca: number }[];
  preliminar: boolean;
  observacao?: string;
}

export interface Avaliacao {
  alarmes: Alarme[];
  hipoteses: Hipotese[];
  avisos: string[];
  ciclos: Ciclo[];
  padroes: Record<string, ClassePadrao>;
}

export const LIMIAR_CONVERSAR = 0.45;
export const LIMIAR_OLHO = 0.25;

/** Sintomas de humor cujo padrão no ciclo decide entre TDPM e piora pré-menstrual. */
const HUMOR = ["irritabilidade", "tristeza", "ansiedade", "oscilacao_humor", "perda_interesse", "concentracao"];

function anosDesdeMenarca(p: Perfil): number | null {
  return p.idadePrimeiraMenstruacao ? p.idade - p.idadePrimeiraMenstruacao : null;
}

/** Sinais tirados dos ciclos: fluxo intenso e irregularidade (diretriz de SOP 2023, STRAW+10, NICE NG88). */
export function sinaisDerivados(ciclos: Ciclo[], p: Perfil): Set<string> {
  const s = new Set<string>();
  if (p.relatoFluxoIntenso) s.add("fluxo_intenso");
  if (p.relatoCiclo === "irregular") s.add("ciclo_irregular");
  if (p.relatoCiclo === "longos") s.add("ciclos_longos");
  if (p.relatoCiclo === "sem_90_dias") s.add("sem_menstruacao");
  if (p.usaHormonio) return s; // ciclo com hormônio não reflete o ciclo natural

  if (ciclos.some((c) => c.diasIntensos >= 2 || c.diasDeMenstruacao > 7 || (c.pbac ?? 0) > LIMITE_PBAC)) {
    s.add("fluxo_intenso");
  }

  const anos = anosDesdeMenarca(p);
  if (anos !== null && anos < 1) return s; // no 1º ano, ciclo irregular é esperado
  const limiteLongo = anos !== null && anos <= 3 ? 45 : 35;
  const duracoes = ciclos.map((c) => c.duracao).filter((d): d is number => d !== null);
  for (const d of duracoes) {
    if (d < 21) s.add("ciclo_irregular");
    if (d > limiteLongo) s.add("ciclos_longos");
    if (d > 90) s.add("sem_menstruacao");
  }
  for (let i = 1; i < duracoes.length; i++) {
    if (Math.abs(duracoes[i] - duracoes[i - 1]) >= 7) s.add("ciclo_irregular");
  }
  return s;
}

/** Presença de um sintoma diário: 1 se moderado ou forte (>= 2) em 2+ dias; 0,5 se leve em 2+ dias. */
export function presencaDiaria(registros: Registro[], sintoma: string): number {
  const fortes = registros.filter((r) => (r.sintomas[sintoma] ?? 0) >= 2).length;
  if (fortes >= 2) return 1;
  const leves = registros.filter((r) => (r.sintomas[sintoma] ?? 0) >= 1).length;
  return leves >= 2 ? 0.5 : 0;
}

function fator(q: Quadro, p: Perfil): number {
  let f = 1;
  for (const m of q.modificadores) {
    const idadeMin = /^idade_min_(\d+)$/.exec(m.se);
    if (idadeMin && p.idade >= Number(idadeMin[1])) f *= m.fator;
  }
  return f;
}

export function avaliar(registros: Registro[], p: Perfil): Avaliacao {
  const avisos: string[] = [];
  const alarmes = ALARMES.filter((a) => p.alarmes?.includes(a.id));
  const ciclos = encontrarCiclos(registros);

  const padroes: Record<string, ClassePadrao> = {};
  for (const s of HUMOR) padroes[s] = classificarPadrao(padraoPorFase(registros, s));
  const ciclosComPadrao = Math.max(0, ...HUMOR.map((s) => padraoPorFase(registros, s).ciclosAvaliados));

  if (p.gestanteOuPuerperio) {
    avisos.push(
      "Na gestação e nos meses depois do parto, os sintomas pedem outra avaliação. " +
        "O app não gera hipóteses nessa fase: leve suas anotações ao pré-natal ou à UBS.",
    );
    return { alarmes, hipoteses: [], avisos, ciclos, padroes };
  }
  if (p.usaHormonio) {
    avisos.push(
      "Você usa método hormonal, que muda o ciclo. A análise de duração do ciclo foi desligada " +
        "e o padrão dos sintomas pode ser diferente do natural.",
    );
  }
  if (p.semMenstruar12Meses) {
    avisos.push("Depois da menopausa, qualquer sangramento precisa ser avaliado.");
  }

  const derivados = sinaisDerivados(ciclos, p);
  const perfil = new Set(p.sintomasPerfil ?? []);
  const anos = anosDesdeMenarca(p);
  const adolescente = anos !== null && anos < 8;

  const hipoteses: Hipotese[] = [];
  for (const q of QUADROS) {
    if (p.idade < q.faixa_etaria.min || p.idade > q.faixa_etaria.max) continue;
    if (p.semMenstruar12Meses && ["tdpm", "piora_pre_menstrual", "sop"].includes(q.id)) continue;

    const sinais = q.sinais.map((s) => {
      const tipo = sintomaPorId.get(s.sintoma)?.tipo;
      let presenca = 0;
      if (tipo === "derivado") presenca = derivados.has(s.sintoma) ? 1 : 0;
      else if (tipo === "perfil") presenca = perfil.has(s.sintoma) ? 1 : 0;
      else if (q.padrao !== "qualquer" && HUMOR.includes(s.sintoma)) {
        const alvo = q.padrao === "luteo" ? ["luteo"] : ["continuo_com_piora"];
        presenca = alvo.includes(padroes[s.sintoma]) ? 1 : 0;
      } else presenca = presencaDiaria(registros, s.sintoma);
      return { sintoma: s.sintoma, presenca, peso: s.peso, essencial: !!s.essencial };
    });

    if (!sinais.some((s) => s.essencial && s.presenca > 0)) continue;
    if (adolescente && q.exige_grupos_adolescente) {
      const ok = q.exige_grupos_adolescente.every((g) =>
        g.some((id) => sinais.find((s) => s.sintoma === id)!.presenca > 0),
      );
      if (!ok) continue;
    }

    // Sinais de apoio contam metade no denominador: ausência deles pesa menos que a dos essenciais.
    const total = sinais.reduce((a, s) => a + (s.essencial ? s.peso : s.peso / 2), 0);
    const soma = sinais.reduce((a, s) => a + s.peso * s.presenca, 0);
    const pontuacao = Math.min(1, (soma / total) * fator(q, p));
    if (pontuacao < LIMIAR_OLHO) continue;

    const ehCiclico = q.padrao !== "qualquer";
    hipoteses.push({
      quadro: q,
      nivel: pontuacao >= LIMIAR_CONVERSAR ? "vale_conversar" : "fique_de_olho",
      pontuacao,
      sinais: sinais.filter((s) => s.presenca > 0).map(({ sintoma, presenca }) => ({ sintoma, presenca })),
      preliminar: ehCiclico && ciclosComPadrao < 2,
      observacao:
        ehCiclico && ciclosComPadrao < 2
          ? "Padrão visto em menos de 2 ciclos. Continue o diário para confirmar."
          : undefined,
    });
  }

  const temHumor = HUMOR.some((s) => presencaDiaria(registros, s) > 0);
  if (temHumor && ciclosComPadrao === 0) {
    avisos.push(
      "Há sintomas de humor no diário, mas ainda não dá para ver o padrão no ciclo. " +
        "Registre até a próxima menstruação e a semana depois dela.",
    );
  }

  hipoteses.sort((a, b) => b.pontuacao - a.pontuacao);
  return { alarmes, hipoteses, avisos, ciclos, padroes };
}
